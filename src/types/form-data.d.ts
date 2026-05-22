import "form-data";

declare module "form-data" {
  interface FormData {
    getBuffer(): Buffer;
  }
}
