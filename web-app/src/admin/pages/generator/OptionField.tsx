import { GeneratorOption, OptionValue } from "./types";

type OptionFieldProps = {
  idPrefix: string;
  option: GeneratorOption;
  value: OptionValue | undefined;
  error?: string;
  disabled?: boolean;
  onChange: (value: OptionValue) => void;
};

const describeDefault = (option: GeneratorOption) => {
  const value = option.default;
  if (value === null || value === undefined || value === false) return null;
  if (option.type === "boolean") return "on";
  return Array.isArray(value) ? value.join(", ") : String(value);
};

// One control per option, picked by its type: text for strings and paths, a switch for flags,
// a select for a single choice, checkboxes for a list of choices, and a number input for numbers.
export default function OptionField({ idPrefix, option, value, error, disabled, onChange }: OptionFieldProps) {
  const id = `${idPrefix}-${option.key}`;
  const defaultText = describeDefault(option);
  const invalid = error ? " is-invalid" : "";
  const help = (
    <div className="form-text">
      {option.description}
      {defaultText !== null && (
        <>
          {" "}
          <span className="text-nowrap">
            Default: <code>{defaultText}</code>
          </span>
        </>
      )}
    </div>
  );
  const feedback = error && <div className="invalid-feedback d-block">{error}</div>;
  const label = (
    <>
      {option.label} <code className="small text-muted">{option.flag}</code>
      {option.required && (
        <span className="text-danger" title="Required">
          {" "}
          *
        </span>
      )}
    </>
  );

  if (option.type === "boolean") {
    return (
      <div className="mb-3">
        <div className="form-check form-switch">
          <input
            className={`form-check-input${invalid}`}
            type="checkbox"
            role="switch"
            id={id}
            checked={value === true}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
          />
          <label className="form-check-label" htmlFor={id}>
            {label}
          </label>
        </div>
        {help}
        {feedback}
      </div>
    );
  }

  if (option.type === "multiEnum") {
    const selected = Array.isArray(value) ? value : [];
    const toggle = (choice: string) =>
      onChange(
        selected.indexOf(choice) >= 0
          ? selected.filter((item) => item !== choice)
          : (option.choices || []).filter((item) => item === choice || selected.indexOf(item) >= 0)
      );
    return (
      <fieldset className="mb-3">
        <legend className="form-label fs-6 mb-1">{label}</legend>
        {(option.choices || []).map((choice) => (
          <div className="form-check form-check-inline" key={choice}>
            <input
              className={`form-check-input${invalid}`}
              type="checkbox"
              id={`${id}-${choice}`}
              checked={selected.indexOf(choice) >= 0}
              disabled={disabled}
              onChange={() => toggle(choice)}
            />
            <label className="form-check-label" htmlFor={`${id}-${choice}`}>
              {choice}
            </label>
          </div>
        ))}
        {help}
        {feedback}
      </fieldset>
    );
  }

  let control;
  if (option.type === "enum") {
    control = (
      <select
        className={`form-select${invalid}`}
        id={id}
        value={typeof value === "string" ? value : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">{defaultText !== null ? `Default (${defaultText})` : "Not set"}</option>
        {(option.choices || []).map((choice) => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
    );
  } else if (option.type === "integer" || option.type === "number") {
    control = (
      <input
        type="number"
        className={`form-control${invalid}`}
        id={id}
        min={option.min}
        step={option.type === "integer" ? 1 : "any"}
        placeholder={defaultText ?? ""}
        value={typeof value === "number" ? value : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    );
  } else if (option.multiline) {
    control = (
      <textarea
        className={`form-control${invalid}`}
        id={id}
        rows={3}
        placeholder={defaultText ?? ""}
        value={typeof value === "string" ? value : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  } else {
    control = (
      <input
        type="text"
        className={`form-control${option.type === "path" ? " font-monospace" : ""}${invalid}`}
        id={id}
        placeholder={defaultText ?? ""}
        value={typeof value === "string" ? value : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      {control}
      {help}
      {feedback}
    </div>
  );
}
