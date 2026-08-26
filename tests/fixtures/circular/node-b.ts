import { NodeC } from './node-c';

export class NodeB {
  name = 'B';
  getC(): NodeC {
    return new NodeC();
  }
}
