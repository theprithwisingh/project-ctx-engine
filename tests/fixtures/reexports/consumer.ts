import { ModA, ModB } from './barrel';

export class BarrelConsumer {
  a = new ModA();
  b = new ModB();
}
