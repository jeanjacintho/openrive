// Keyframe copy/paste: spacing, cubic easing, retargeting and skipped incompatible properties.
import { allKeyframes, copyKeyframes, pasteKeyframes } from '@openrive/rive/ops';
import { exportRiv, importRiv } from '@openrive/rive/document';
import { newDoc, newParametricShape } from '@openrive/rive/factory';
import { addAnimation, addKeyframes } from '@openrive/rive/api';

const doc = newDoc('Keyframes');
const ab = doc.artboards[0]!;
const box = newParametricShape('rectangle', ab.id, 100, 100, 80, 80, 0xff000000);
const box2 = newParametricShape('rectangle', ab.id, 300, 100, 80, 80, 0xffff0000);
ab.objects.push(...box, ...box2);
const sourceId = box[0]!.id;
const targetId = box2[0]!.id;
box[0]!.props.name = 'Box';
box2[0]!.props.name = 'Box 2';
addAnimation(doc, { artboard: ab.id, name: 'Move', duration: 4 });
addKeyframes(doc, {
  artboard: ab.id,
  animation: 'Move',
  object: sourceId,
  property: 'x',
  keys: [
    { frame: 10, value: 0, ease: 'Ease In Out' },
    { frame: 30, value: 100, ease: 'linear' },
  ],
});
const anim = ab.animations.find((a) => a.props.name === 'Move')!;
const ids = allKeyframes(anim).map((k) => k.kf.id);
if (ids.length !== 2) throw new Error(`expected 2 keys, got ${ids.length}`);
const clip = copyKeyframes(ab, anim, ids);
if (!clip) throw new Error('copyKeyframes returned null');
if (clip.baseFrame !== 10 || clip.entries.length !== 2) throw new Error(`unexpected clipboard ${JSON.stringify(clip)}`);
if (!clip.entries.some((e) => e.bezier)) throw new Error('cubic easing was not captured');

// paste onto a different object at frame 100: spacing is preserved and easing stays
const result = pasteKeyframes(ab, anim, clip, 100, targetId);
if (result.skipped !== 0 || result.keyframes.length !== 2) throw new Error(`unexpected paste result ${JSON.stringify(result)}`);
const pasted = allKeyframes(anim).filter((k) => k.kf.id && result.keyframes.includes(k.kf.id));
const frames = pasted.map((k) => Number(k.kf.props.frame)).sort((a, b) => a - b);
if (frames.join(',') !== '100,120') throw new Error(`wrong pasted frames ${frames.join(',')}`);
if (!pasted.some((k) => typeof k.kf.props.interpolatorId === 'string')) throw new Error('cubic interpolator was not recreated on paste');

// keys that do not fit the target are skipped and counted
const incompatible = { ...clip, entries: clip.entries.map((e) => ({ ...e, propertyKey: 999999 })) };
const clamped = pasteKeyframes(ab, anim, clip, 9999, targetId);
if (clamped.skipped !== 2 || clamped.keyframes.length !== 0) throw new Error(`paste past the end should be skipped: ${JSON.stringify(clamped)}`);
const duration = Number(anim.props.duration);
if (allKeyframes(anim).some((k) => Number(k.kf.props.frame) > duration)) throw new Error('a keyframe ended up past the animation duration');
const skipped = pasteKeyframes(ab, anim, incompatible, 200, targetId);
if (skipped.skipped !== 2 || skipped.keyframes.length !== 0) throw new Error(`expected skipped keys, got ${JSON.stringify(skipped)}`);

const bytes = exportRiv(doc);
if (!Buffer.from(exportRiv(importRiv(bytes))).equals(Buffer.from(bytes))) throw new Error('doc with pasted keyframes did not round-trip');
console.log('keyframe clipboard: OK');
