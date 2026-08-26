// basic/a.ts
import { ServiceB } from './b';

export class ServiceA {
  constructor(private b: ServiceB = new ServiceB()) {}
}
