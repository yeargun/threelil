// JS twin of app.lil against `three`.
import { Object3D, VectorKeyframeTrack, QuaternionKeyframeTrack, AnimationClip, AnimationMixer } from 'three';
const box = new Object3D();
const pos = new VectorKeyframeTrack('.position', [0, 1, 2], [0, 0, 0, 30, 0, 0, 0, 0, 0]);
const rot = new QuaternionKeyframeTrack('.quaternion', [0, 1, 2], [0, 0, 0, 1, 0, 0.7071, 0, 0.7071, 0, 0, 0, 1]);
const clip = new AnimationClip('Action', -1, [pos, rot]);
const mixer = new AnimationMixer(box);
mixer.clipAction(clip).play();
for (let i = 0; i < 60; i++) mixer.update(1 / 60);
console.log(box.position.x, box.quaternion.y);
