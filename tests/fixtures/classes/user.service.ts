import { IService } from './service.interface';
import { Dog } from './dog';

export class UserService implements IService {
  constructor(private pet: Dog = new Dog()) {}

  async execute(input: string): Promise<string> {
    return `${input}-${this.pet.makeSound()}`;
  }
}
