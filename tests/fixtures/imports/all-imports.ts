// Named import
import { Dep1, Dep1Helper } from './dep1';
// Default import
import Dep2Default from './dep2';
// Namespace import & type import
import * as Dep3Namespace from './dep3';
import type { IDep3 } from './dep3';

export class AllImportsConsumer {
  constructor(
    private dep1: Dep1 = new Dep1(),
    private dep2: Dep2Default = new Dep2Default()
  ) {}

  useNamespace() {
    return Dep3Namespace.CONST_A;
  }
}
