import { applyThemeColor, defineColor } from './api';
import { RiveDoc } from './document';
import { newDoc } from './factory';

/** Base document for starter templates: custom size, background theme color, no default timeline/SM. */
export function base(name: string, width = 500, height = 500, bg = '#1d1d24'): RiveDoc {
  const doc = newDoc(name);
  const ab = doc.artboards[0];
  ab.artboard.props.width = width;
  ab.artboard.props.height = height;
  // start without the default timeline / state machine; templates add their own
  ab.animations = [];
  ab.stateMachines = [];
  defineColor(doc, 'Background', bg);
  applyThemeColor(doc, ab.artboard.id, 'Background');
  return doc;
}
