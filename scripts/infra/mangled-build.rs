use lilscript::compilation_policy::WorkDomain;
use lilscript::config::{load_project_config, CompressionCostModel};
use lilscript::js::{
    manifest::one_file_layout,
    selection::{Plan, Style},
    OutputFamilies,
};
use lilscript::program::publication::{ArtifactRuntimeEvidence, CandidateError, OutputTactics};
use lilscript::{
    configured_entries, manifest_v3, with_checked_entries, ManifestFile, ManifestOutput,
    ServiceOptions,
};
use std::path::Path;

fn main() {
    if let Err(error) = build() {
        eprintln!("{error}");
        std::process::exit(1);
    }
}

fn build() -> Result<(), String> {
    let args = std::env::args().skip(1).collect::<Vec<_>>();
    let [input, config, directory, filename, objective] = args.as_slice() else {
        return Err("usage: mangled-build ENTRY CONFIG OUTPUT_DIR FILENAME OBJECTIVE".into());
    };
    let input = Path::new(input);
    let directory = Path::new(directory);
    let config = load_project_config(input, Some(Path::new(config)))
        .map_err(|error| error.to_string())?
        .config;
    let codec = match objective.as_str() {
        "raw" => CompressionCostModel::Raw,
        "gzip" => CompressionCostModel::Gzip,
        "brotli" => CompressionCostModel::Brotli,
        _ => return Err(format!("unknown objective {objective}")),
    };
    let entries = configured_entries(input, &config);
    let options = ServiceOptions {
        logical_work: u64::MAX,
        objectives: Some(lilscript::js::selection::Objectives::One(codec)),
        ..ServiceOptions::default()
    };
    let (result, finished) = with_checked_entries(&entries, &config, options, |session| {
        let (compilation, source, policy) = session.parts_mut();
        let domain = WorkDomain::Baseline;
        let candidate = compilation.direct_javascript(source, policy, domain)?;
        let mut best = None;
        let styles = Plan::seeds_for_policy(policy)?
            .iter()
            .copied()
            .filter(|style| *style != Style::Source);
        for seed in [CompressionCostModel::Brotli, CompressionCostModel::Raw] {
            let mut choices = OutputTactics::from_policy(policy);
            choices.families = OutputFamilies::seed(seed).permitted(policy);
            choices.families.property_mangling = true;
            let (artifact, plan, size) = compilation.with_javascript_output_choices_in(
                candidate,
                policy,
                choices.clone(),
                domain,
                |output| {
                    let plans = styles
                        .clone()
                        .map(|style| Plan::spelled(style, seed == CompressionCostModel::Raw));
                    let mut best = None;
                    for plan in plans {
                        let artifact = output.render(&plan)?;
                        let size = output.measure(artifact, codec)?;
                        if best
                            .as_ref()
                            .is_none_or(|(_, _, best_size)| size < *best_size)
                        {
                            if let Some((previous, _, _)) = best {
                                output.discard_artifact(previous)?;
                            }
                            best = Some((artifact, plan, size));
                        } else {
                            output.discard_artifact(artifact)?;
                        }
                    }
                    let (artifact, plan, size) = best.ok_or(CandidateError::NotJavaScript)?;
                    Ok::<_, CandidateError>((output.retain_artifact(artifact)?, plan, size))
                },
            )??;
            if best
                .as_ref()
                .is_none_or(|(_, _, _, best_size)| size < *best_size)
            {
                if let Some((previous, _, _, _)) = best {
                    compilation.discard_artifact(previous)?;
                }
                best = Some((artifact, choices, plan, size));
            } else {
                compilation.discard_artifact(artifact)?;
            }
        }
        let (artifact, mut choices, plan, _) = best.ok_or(CandidateError::NotJavaScript)?;
        let (applied, mangled_code, sizes, has_layout) =
            compilation.with_artifact(artifact, |view| {
                let code = view.layout.map_or(view.javascript, |layout| {
                    view.files[layout.entries[0].file as usize].code.as_str()
                });
                (
                    view.output.families.property_mangling,
                    code.to_owned(),
                    view.sizes,
                    view.layout.is_some(),
                )
            })?;
        if !applied {
            return Err(CandidateError::Artifact("property mangling was dropped"));
        }
        choices.families.property_mangling = false;
        let renamed = compilation.with_javascript_output_choices_in(
            candidate,
            policy,
            choices,
            domain,
            |output| {
                let original = output.render(&plan)?;
                output.with_artifact(original, |view| {
                    let code = view.layout.map_or(view.javascript, |layout| {
                        view.files[layout.entries[0].file as usize].code.as_str()
                    });
                    code != mangled_code
                })
            },
        )??;
        let receipt = compilation.qualify_artifact(
            artifact,
            policy,
            codec,
            ArtifactRuntimeEvidence::default(),
            None,
            domain,
        )?;
        if has_layout {
            Ok((
                Some(compilation.take_qualified_files(receipt)?),
                String::new(),
                sizes,
                renamed,
            ))
        } else {
            Ok((
                None,
                compilation.take_qualified_artifact(receipt)?,
                sizes,
                renamed,
            ))
        }
    })
    .map_err(|error| error.to_string())?;
    let (delivery, code, sizes, renamed) =
        result.map_err(|error: CandidateError| format!("{error:?}"))?;
    let inputs = &finished.report["inputs"];
    let inputs_modules = inputs["modules"]
        .as_array()
        .ok_or("missing input modules")?;
    let root_module = inputs["root"].as_u64().unwrap_or(0) as usize;
    let base = Path::new(
        inputs_modules[root_module]["path"]
            .as_str()
            .unwrap_or_default(),
    )
    .parent()
    .unwrap_or(Path::new(""));
    let modules = inputs_modules
        .iter()
        .map(|module| {
            let path = Path::new(module["path"].as_str().unwrap_or_default());
            path.strip_prefix(base)
                .unwrap_or(path)
                .to_string_lossy()
                .into_owned()
        })
        .collect::<Vec<_>>();
    std::fs::create_dir_all(directory).map_err(|error| error.to_string())?;
    let mut manifest = if let Some(delivery) = delivery {
        for file in &delivery.files {
            std::fs::write(directory.join(&file.name), &file.code)
                .map_err(|error| error.to_string())?;
        }
        manifest_v3(
            &[ManifestOutput {
                files: delivery
                    .files
                    .iter()
                    .map(|file| ManifestFile {
                        name: &file.name,
                        code: &file.code,
                        sizes: file.sizes,
                    })
                    .collect(),
                layout: &delivery.layout,
            }],
            &modules,
            codec,
        )
    } else {
        std::fs::write(directory.join(filename), &code).map_err(|error| error.to_string())?;
        manifest_v3(
            &[ManifestOutput {
                files: vec![ManifestFile {
                    name: filename,
                    code: &code,
                    sizes,
                }],
                layout: &one_file_layout(&entries[0].name, modules.len()),
            }],
            &modules,
            codec,
        )
    };
    manifest["inputs"] = inputs.clone();
    manifest["source_sha256"] = finished.report["source_sha256"].clone();
    manifest["propertyMangling"]["applied"] = true.into();
    manifest["propertyMangling"]["renamed"] = renamed.into();
    std::fs::write(
        directory.join("lilscript.manifest.json"),
        format!("{manifest:#}\n"),
    )
    .map_err(|error| error.to_string())?;
    Ok(())
}
