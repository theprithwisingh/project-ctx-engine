import { BaseAnimal } from './animal';

export class Dog extends BaseAnimal {
  makeSound(): string {
    return 'woof';
  }
}
