import { GeneratorCommand, GeneratorOption, GeneratorSpec, OptionValue, OptionValues, ValidationError } from "./types";

// Mirrors article_generator/server/validation.py, so the preview shows exactly the argv the
// server will run (both are tested against article-generator/tests/fixtures/generator_argv_cases.json)
// and the form can point out mistakes before the server rejects them.

export const isSet = (value: OptionValue | undefined): boolean => {
  if (value === null || value === undefined || value === false) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

const formatValue = (value: OptionValue) => (typeof value === "string" ? value.trim() : String(value));

// Only options that are set are passed; the rest keep the command's own defaults. Values are
// passed as `--flag=value`, so one starting with "-" can't be read as another flag.
export const toArgs = (command: GeneratorCommand, values: OptionValues): string[] => {
  const argv: string[] = [];
  command.options.forEach((option) => {
    const value = values[option.key];
    if (!isSet(value)) return;
    if (option.type === "boolean") argv.push(option.flag);
    else if (option.type === "multiEnum") argv.push(option.flag, ...(value as string[]));
    else argv.push(`${option.flag}=${formatValue(value)}`);
  });
  return argv;
};

// POSIX shell quoting, for showing (and copying) the command.
export const shellQuote = (arg: string) =>
  /^[A-Za-z0-9_\-=.,/:@+%]+$/.test(arg) ? arg : `'${arg.replace(/'/g, `'\\''`)}'`;

export const formatCommand = (spec: GeneratorSpec, command: GeneratorCommand, argv: string[]) =>
  [`cd ${spec.invocation.cwd} &&`, spec.invocation.python, "-m", command.module, ...argv.map(shellQuote)].join(" ");

const typeProblem = (option: GeneratorOption, value: OptionValue): string | null => {
  switch (option.type) {
    case "integer":
    case "number":
      if (typeof value !== "number" || !isFinite(value) || (option.type === "integer" && Math.floor(value) !== value)) {
        return option.type === "integer" ? "must be a whole number" : "must be a number";
      }
      if (option.min !== undefined && value < option.min) return `must be at least ${option.min}`;
      return null;
    case "string":
    case "path": {
      const text = String(value).trim();
      if (text.indexOf("\n") >= 0 && !option.multiline) return "contains characters that aren't allowed";
      if (option.pattern && !new RegExp(`^(?:${option.pattern})$`).test(text)) {
        return option.patternHint || `must match ${option.pattern}`;
      }
      if (option.type === "path" && !/\.json$/.test(text)) return "must be a .json file";
      return null;
    }
    case "enum":
      return (option.choices || []).indexOf(value as string) >= 0 ? null : `must be one of ${(option.choices || []).join(", ")}`;
    default:
      return null;
  }
};

// Paths are only checked for shape here; whether they stay inside the repo is the server's call.
export const validateValues = (command: GeneratorCommand, values: OptionValues): ValidationError[] => {
  const errors: ValidationError[] = [];
  const byKey: Record<string, GeneratorOption> = {};
  command.options.forEach((option) => (byKey[option.key] = option));
  const present = (key: string) => isSet(values[key]);

  command.options.forEach((option) => {
    if (!present(option.key)) {
      if (option.required) errors.push({ key: option.key, message: `${option.flag} is required` });
      return;
    }
    const problem = typeProblem(option, values[option.key]);
    if (problem) {
      errors.push({ key: option.key, message: `${option.flag} ${problem}` });
      return;
    }
    (option.requires || []).forEach((needed) => {
      if (!present(needed)) errors.push({ key: option.key, message: `${option.flag} needs ${byKey[needed].flag}` });
    });
    (option.conflicts || []).forEach((clash) => {
      if (present(clash)) errors.push({ key: option.key, message: `${option.flag} can't be used with ${byKey[clash].flag}` });
    });
  });

  command.exactlyOne.forEach((group) => {
    const chosen = group.filter(present);
    if (chosen.length !== 1) {
      const flags = group.map((key) => byKey[key].flag).join(" or ");
      errors.push({ key: group[0], message: chosen.length === 0 ? `Set one of ${flags}` : `Set only one of ${flags}` });
    }
  });

  return errors;
};
