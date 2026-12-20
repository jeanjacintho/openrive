// Brand template: the OpenRive mark (two interlocking motion arcs).
import {
  addAnimation,
  addInput,
  addKeyframes,
  addListener,
  addShape,
  addState,
  addStateMachine,
  addTransition,
  applyThemeColor,
  defineColor,
  getArtboard,
} from './api';
import { newLayer } from './factory';
import { moveBefore } from './ops';
import { OPENRIVE_LOGO_SVG } from './logo-svg';
import { importSvg } from './svg';
import { addTheme, applyTheme, setSwatchColor } from './theme';
import { base } from './templates-base';
import type { RiveDoc } from './document';
import type { Template } from './templates';

/** Adds a layer to a state machine and returns its name. */
function addLayer(doc: RiveDoc, sm: string, name: string) {
  const ab = getArtboard(doc);
  const machine = ab.stateMachines.find((m) => m.props.name === sm)!;
  machine.children!.push(newLayer(name));
  return name;
}

export const openriveLogo: Template = {
  id: 'openrive-logo',
  name: 'OpenRive Logo',
  description: 'The OpenRive mark with gently floating arcs, a hover tilt, and a springy click bounce.',
  learn: ['SVG import', 'Keyframes', 'State machine layers', 'Hover and click listeners'],
  build() {
    const doc = base('OpenRive Logo', 500, 500, '#f5f5f2');
    const ab = getArtboard(doc);
    defineColor(doc, 'Arc A', '#4f46e5');
    defineColor(doc, 'Arc B', '#06b6d4');

    const { group, shapes } = importSvg(OPENRIVE_LOGO_SVG, {
      artboard: ab,
      x: 250,
      y: 250,
      width: 300,
      name: 'Logo',
      names: ['Upper Arc', 'Lower Arc'],
    });
    const [upper, lower] = shapes;
    applyThemeColor(doc, 'Upper Arc', 'Arc A');
    applyThemeColor(doc, 'Lower Arc', 'Arc B');

    // Intro: fade and spring the mark in, then stay at rest.
    addAnimation(doc, { name: 'Intro', duration: 0.9, loop: 'oneShot' });
    addKeyframes(doc, {
      animation: 'Intro',
      object: 'Logo',
      property: 'opacity',
      keys: [
        { frame: 0, value: 0, ease: 'easeOut' },
        { frame: 24, value: 1 },
      ],
    });
    // the Logo group's scale fits the SVG to 300px; keep that as the rest value
    const rest = group.props.scaleX as number;
    for (const p of ['scaleX', 'scaleY'])
      addKeyframes(doc, {
        animation: 'Intro',
        object: 'Logo',
        property: p,
        keys: [
          { frame: 0, value: rest * 0.66, ease: 'easeOutBack' },
          { frame: 42, value: rest },
        ],
      });

    // Float: a calm upward drift on the two arcs, independent from the logo group.
    addAnimation(doc, { name: 'Float', duration: 3.2, loop: 'loop' });
    const upperY = Number(upper.props.y ?? 0);
    const lowerY = Number(lower.props.y ?? 0);
    addKeyframes(doc, {
      animation: 'Float',
      object: 'Upper Arc',
      property: 'y',
      keys: [
        { frame: 0, value: upperY + 4, ease: 'easeInOut' },
        { frame: 96, value: upperY - 4, ease: 'easeInOut' },
        { frame: 192, value: upperY + 4 },
      ],
    });
    addKeyframes(doc, {
      animation: 'Float',
      object: 'Lower Arc',
      property: 'y',
      keys: [
        { frame: 0, value: lowerY - 4, ease: 'easeInOut' },
        { frame: 96, value: lowerY + 4, ease: 'easeInOut' },
        { frame: 192, value: lowerY - 4 },
      ],
    });

    // Hover: tilt the two arcs slightly away from each other.
    addAnimation(doc, { name: 'Calm', duration: 0.25, loop: 'oneShot' });
    addAnimation(doc, { name: 'Dilate', duration: 0.4, loop: 'oneShot' });
    for (const [name, turn] of [
      ['Upper Arc', 6],
      ['Lower Arc', -6],
    ] as const) {
      addKeyframes(doc, { animation: 'Calm', object: name, property: 'rotationDegrees', keys: [{ frame: 0, value: 0 }] });
      addKeyframes(doc, {
        animation: 'Dilate',
        object: name,
        property: 'rotationDegrees',
        keys: [
          { frame: 0, value: 0, ease: 'easeOutBack' },
          { frame: 24, value: turn },
        ],
      });
    }

    // Click: spring the whole mark when poked.
    addAnimation(doc, { name: 'Still', duration: 0.1, loop: 'oneShot' });
    addAnimation(doc, { name: 'Poke', duration: 0.6, loop: 'oneShot' });
    for (const p of ['scaleX', 'scaleY'])
      addKeyframes(doc, {
        animation: 'Poke',
        object: 'Logo',
        property: p,
        keys: [
          { frame: 0, value: rest, ease: 'easeOut' },
          { frame: 6, value: rest * 0.92, ease: 'easeOutBack' },
          { frame: 24, value: rest * 1.06, ease: 'easeInOut' },
          { frame: 36, value: rest },
        ],
      });
    addKeyframes(doc, {
      animation: 'Poke',
      object: 'Logo',
      property: 'rotationDegrees',
      keys: [
        { frame: 0, value: 0, ease: 'easeOut' },
        { frame: 8, value: -4, ease: 'easeInOut' },
        { frame: 20, value: 3, ease: 'easeInOut' },
        { frame: 32, value: 0 },
      ],
    });

    // state machine with three independent layers
    addStateMachine(doc, { name: 'Logo' });
    addInput(doc, { type: 'boolean', name: 'hover' });
    addInput(doc, { type: 'trigger', name: 'poke' });
    const machine = ab.stateMachines[0];
    machine.children!.find((c) => c.type === 'StateMachineLayer')!.props.name = 'Click';
    addState(doc, { layer: 'Click', animation: 'Intro', x: 200, y: 20 });
    addState(doc, { layer: 'Click', animation: 'Still', x: 380, y: 20 });
    addState(doc, { layer: 'Click', animation: 'Poke', x: 380, y: 100 });
    addTransition(doc, { layer: 'Click', from: 'entry', to: 'Intro' });
    addTransition(doc, { layer: 'Click', from: 'Intro', to: 'Still', exitTimeMs: 900 });
    addTransition(doc, { layer: 'Click', from: 'Still', to: 'Poke', conditions: [{ input: 'poke' }] });
    addTransition(doc, { layer: 'Click', from: 'Poke', to: 'Still', exitTimeMs: 600 });

    addLayer(doc, 'Logo', 'Motion');
    addState(doc, { layer: 'Motion', animation: 'Float', x: 200, y: 20 });
    addTransition(doc, { layer: 'Motion', from: 'entry', to: 'Float' });

    addLayer(doc, 'Logo', 'Hover');
    addState(doc, { layer: 'Hover', animation: 'Calm', x: 200, y: 20 });
    addState(doc, { layer: 'Hover', animation: 'Dilate', x: 380, y: 20 });
    addTransition(doc, { layer: 'Hover', from: 'entry', to: 'Calm' });
    addTransition(doc, { layer: 'Hover', from: 'Calm', to: 'Dilate', conditions: [{ input: 'hover', value: true }] });
    addTransition(doc, { layer: 'Hover', from: 'Dilate', to: 'Calm', durationMs: 200, conditions: [{ input: 'hover', value: false }] });

    // a transparent full-artboard shape catches pointer events anywhere (drawn behind everything)
    const hit = addShape(doc, { kind: 'rectangle', name: 'Hit Area', x: 250, y: 250, width: 500, height: 500, fill: '#ffffff00' });
    moveBefore(ab, hit.id, null, ab.artboard.id); // last = drawn at the back
    addListener(doc, { target: 'Hit Area', event: 'enter', name: 'Hover mark', actions: [{ input: 'hover', value: true }] });
    addListener(doc, { target: 'Hit Area', event: 'exit', name: 'Leave mark', actions: [{ input: 'hover', value: false }] });
    addListener(doc, { target: 'Hit Area', event: 'click', name: 'Poke mark', actions: [{ input: 'poke' }] });

    // light + dark themes
    doc.editor!.themes[0].name = 'Light';
    const dark = addTheme(doc, 'Dark');
    const id = (n: string) => doc.editor!.swatches.find((s) => s.name === n)!.id;
    setSwatchColor(doc, id('Background'), 0xff121316, dark.id);
    setSwatchColor(doc, id('Arc A'), 0xff818cf8, dark.id);
    setSwatchColor(doc, id('Arc B'), 0xff22d3ee, dark.id);
    applyTheme(doc, doc.editor!.themes[0].id);
    return doc;
  },
};
