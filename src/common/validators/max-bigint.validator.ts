import { registerDecorator, ValidationOptions } from "class-validator";

const MAX_BIGINT_STRING = "9223372036854775807";

const isTooLarge = (value: string): boolean => {
  if (value.length !== MAX_BIGINT_STRING.length) {
    return value.length > MAX_BIGINT_STRING.length;
  }
  return value > MAX_BIGINT_STRING;
};

export const MaxBigIntString = (
  validationOptions?: ValidationOptions,
): PropertyDecorator => {
  return (target: object, propertyKey: string | symbol): void => {
    registerDecorator({
      name: "MaxBigIntString",
      target: target.constructor,
      propertyName: propertyKey.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          if (typeof value !== "string") {
            return false;
          }
          if (!/^[0-9]+$/.test(value)) {
            return false;
          }
          return !isTooLarge(value);
        },
        defaultMessage(): string {
          return "amountMinor exceeds max bigint";
        },
      },
    });
  };
};

export const MAX_BIGINT = MAX_BIGINT_STRING;
