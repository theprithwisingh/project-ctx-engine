import { NodeA } from './node-a';

export class NodeC {
  name = 'C';
  getA(): NodeA {
    return new NodeA();
  }
}
