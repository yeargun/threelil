// JS twin of app.lil against `three`.
import { ObjectLoader } from 'three';
import { SCENE } from './scene.mjs';
const scene = new ObjectLoader().parse(JSON.parse(SCENE));
const box = scene.getObjectByName('box');
console.log(scene.children.length, box.position.z, box.geometry.parameters.depth, box.material.roughness, scene.fog.far);
