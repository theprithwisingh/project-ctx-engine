import { NodeB } from './node-b';

export class NodeA {
  name = 'A';
  getB(): NodeB {
    return new NodeB();
  }
}
