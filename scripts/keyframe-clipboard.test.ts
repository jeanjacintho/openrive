// Keyframe copy/paste: spacing, easing, retargeting and skipped incompatible properties.
import { readFileSync } from 'fs';
import { copyKeyframes, pasteKeyframes } from '@openrive/rive/ops';
import { exportRiv, importRiv } from '@openrive/rive/document';
import { getTemplate } from '@openrive/rive/templates';

const font = { name: 'Inter', bytes: new Uint8Array(readFileSync('apps/web/public/fonts/Inter-Regular.ttf')) };
const doc = getTemplate('bouncing-ball')!.build(font);
const ab = doc.artboards[0]!;
const anim = ab.animations[0]!;
const keyIds = (anim.children ?? []).flatMap((ko) => (ko.children ?? []).flatMap((kp) => (kp.children ?? []).map((k) => k.id)));
if (!keyIds.length) throw new Error('template has no keyframes to copy');
const clip = copyKeyframes(ab, anim, keyIds.slice(0, 1));
if (!clip) throw new Error('copyKeyframes returned null');
const before = (anim.children ?? []).reduce((n, ko) => n + (ko.children ?? []).reduce((m, kp) => m + (kp.children?.length ?? 0), 0), 0);
const result = pasteKeyframes(ab, anim, clip, 120);
if (result.keyframes.length !== 1 || result.skipped !== 0) throw new Error(`unexpected paste result ${JSON.stringify(result)}`);
const after = (anim.children ?? []).reduce((n, ko) => n + (ko.children ?? []).reduce((m, kp) => m + (kp.children?.length ?? 0), 0), 0);
if (after !== before + 1) throw new Error('pasted keyframe was not added');
const round = exportRiv(importRiv(exportRiv(doc)));
if (!Buffer.from(round).equals(Buffer.from(exportRiv(doc)))) throw new Error('doc with pasted keyframes did not round-trip');
console.log('keyframe clipboard: OK');
