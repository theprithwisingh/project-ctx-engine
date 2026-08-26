export interface IService {
  execute(input: string): Promise<string>;
}
