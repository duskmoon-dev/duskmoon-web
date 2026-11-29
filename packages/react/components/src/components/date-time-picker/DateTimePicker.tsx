import {
  mountDateTimePicker,
  normalizeDateTimePickerValue,
  type DateTimePickerController,
  type DateTimePickerInputOptions,
  type DateTimePickerOptions,
  type DateTimeSelection,
} from "@duskmoon-dev/core/date-time-picker";
import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type {
  DateTimePickerBaseProps,
  DateTimePickerInputProps,
  DateTimePickerProps,
  DateTimeRangePickerProps,
} from "./DateTimePicker.types";

function inputOptions(
  input: DateTimePickerInputProps | undefined,
): DateTimePickerInputOptions | undefined {
  if (!input) return undefined;

  const {
    "aria-label": label,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    ...options
  } = input;
  return { ...options, label, ariaLabelledBy, ariaDescribedBy };
}

type LegacyInputProps = ComponentProps<"input">;

export function legacyPickerInputOptions(
  input: LegacyInputProps | undefined,
  placeholder: string,
  idSuffix = "",
): DateTimePickerInputOptions {
  return {
    id: input?.id ? `${input.id}${idSuffix}` : undefined,
    name: input?.name,
    placeholder,
    autoComplete: input?.autoComplete,
    form: input?.form,
    required: input?.required,
    readOnly: input?.readOnly,
    pattern: input?.pattern,
    minLength: input?.minLength,
    maxLength: input?.maxLength,
    label: input?.["aria-label"],
    ariaLabelledBy: input?.["aria-labelledby"],
    ariaDescribedBy: input?.["aria-describedby"],
    ariaInvalid:
      input?.["aria-invalid"] === true || input?.["aria-invalid"] === "true",
  };
}

const managedInputProps = new Set([
  "value",
  "defaultValue",
  "type",
  "className",
  "data-input",
  "id",
  "name",
  "form",
  "autoComplete",
  "placeholder",
  "required",
  "readOnly",
  "disabled",
  "pattern",
  "minLength",
  "maxLength",
  "min",
  "max",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-invalid",
  "aria-required",
  "onChange",
  "onFocus",
  "onBlur",
]);

interface PickerHostProps extends DateTimePickerBaseProps {
  options: DateTimePickerOptions;
  legacyInputs?: readonly (LegacyInputProps | undefined)[];
  rangeSeparator?: ReactNode;
  presetLabels?: readonly ReactNode[];
  onInputBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onInputFocus?: (event: FocusEvent<HTMLInputElement>) => void;
}

export const PickerHost = forwardRef<HTMLDivElement, PickerHostProps>(
  function PickerHost(
    {
      options,
      legacyInputs,
      rangeSeparator,
      presetLabels,
      onInputBlur,
      onInputFocus,
      className,
      label,
      min,
      max,
      precision,
      disabled,
      allowClear,
      size,
      status,
      disabledDate,
      disabledTime,
      open,
      defaultOpen,
      onOpenChange,
      ...props
    },
    ref,
  ) {
    const hostRef = useRef<HTMLDivElement>(null);
    const controller = useRef<DateTimePickerController | null>(null);
    const hydratedValue = useRef<DateTimeSelection | undefined>(undefined);
    const [inputContainers, setInputContainers] = useState<
      readonly [HTMLElement, HTMLElement] | null
    >(null);
    const enhanced = inputContainers !== null;
    const [presetTargets, setPresetTargets] = useState<HTMLElement[]>([]);
    const [separatorTarget, setSeparatorTarget] = useState<HTMLElement | null>(
      null,
    );
    const customSeparator =
      rangeSeparator !== undefined && typeof rangeSeparator !== "string";
    useImperativeHandle(ref, () => hostRef.current!, []);

    useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      if (!enhanced) {
        if (options.value === undefined) {
          const inputs = Array.from(
            host.querySelectorAll<HTMLInputElement>("[data-input]"),
          );
          if (inputs.some((input) => input.value !== input.defaultValue)) {
            const values = inputs.map((input) =>
              normalizeDateTimePickerValue(input.value, {
                ...options,
                precision,
              }),
            );
            if (inputs.every((input, index) => !input.value || values[index]))
              hydratedValue.current = options.range
                ? [values[0] ?? "", values[1] ?? ""]
                : values[0];
          }
        }
        const containers = [
          host.ownerDocument.createElement("span"),
          host.ownerDocument.createElement("span"),
        ] as const;
        for (const container of containers)
          container.style.display = "contents";
        setInputContainers(containers);
        return;
      }

      function syncPresetTargets() {
        const targets = presetLabels
          ? Array.from(
              host!.querySelectorAll<HTMLElement>(
                ".dm-datetime-presets > button",
              ),
            )
          : [];
        setPresetTargets((previous) =>
          targets.length === previous.length &&
          targets.every((target, index) => target === previous[index])
            ? previous
            : targets,
        );
      }

      const nextOptions: DateTimePickerOptions = {
        ...options,
        label,
        min,
        max,
        precision,
        disabled,
        allowClear,
        size,
        status,
        disabledDate,
        disabledTime,
        open,
        defaultOpen,
        onOpenChange(next) {
          syncPresetTargets();
          onOpenChange?.(next);
        },
      };
      if (rangeSeparator !== undefined) {
        nextOptions.separator =
          typeof rangeSeparator === "string" ? rangeSeparator : "";
      }

      if (controller.current) controller.current.update(nextOptions);
      else {
        controller.current = mountDateTimePicker(
          host,
          nextOptions,
          inputContainers,
        );
        if (hydratedValue.current !== undefined) {
          controller.current.update({
            ...nextOptions,
            value: hydratedValue.current,
          });
          controller.current.update(nextOptions);
          hydratedValue.current = undefined;
        }
      }
      syncPresetTargets();
      if (customSeparator) {
        const target = host.querySelector<HTMLElement>(
          ".dm-datetime-separator",
        );
        if (separatorTarget !== target) setSeparatorTarget(target);
      }
    });

    useLayoutEffect(
      () => () => {
        controller.current?.destroy();
        controller.current = null;
      },
      [],
    );

    const initialValue =
      options.value !== undefined ? options.value : options.defaultValue;
    const initialFields =
      typeof initialValue === "string" ? [initialValue] : initialValue;
    const normalizedInitialFields = initialFields?.map((value) =>
      normalizeDateTimePickerValue(value, { ...options, precision }),
    );
    const initialValues =
      options.range && !options.mode && !normalizedInitialFields?.every(Boolean)
        ? null
        : normalizedInitialFields;
    const initialInputs = options.range
      ? [options.startInput, options.endInput]
      : [options.input];

    function renderInput(index: number) {
      const input = initialInputs[index];
      const legacy = legacyInputs?.[index];
      const callerProps = Object.fromEntries(
        Object.entries(legacy ?? {}).filter(
          ([name]) => !managedInputProps.has(name),
        ),
      );
      return (
        <input
          key={index}
          {...callerProps}
          {...(!enhanced
            ? {
                id: input?.id,
                name: input?.name,
                form: input?.form,
                autoComplete: input?.autoComplete ?? "off",
                placeholder: input?.placeholder,
                required: input?.required,
                readOnly: input?.readOnly,
                pattern: input?.pattern,
                minLength: input?.minLength,
                maxLength: input?.maxLength,
                disabled,
                "aria-label": input?.label ?? label,
                "aria-labelledby": input?.ariaLabelledBy,
                "aria-describedby": input?.ariaDescribedBy,
                "aria-invalid": input?.ariaInvalid,
              }
            : {})}
          type="text"
          data-input={index}
          className="datetime-picker-input"
          defaultValue={enhanced ? undefined : (initialValues?.[index] ?? "")}
          onFocus={onInputFocus}
          onBlur={onInputBlur}
          onInput={(event) => {
            legacy?.onInput?.(event);
            event.stopPropagation();
          }}
          onChange={(event) => event.stopPropagation()}
        />
      );
    }

    return (
      <>
        <div
          {...props}
          ref={hostRef}
          className={
            className ? `dm-datetime-picker ${className}` : "dm-datetime-picker"
          }
        >
          {inputContainers
            ? inputContainers.map((container, index) =>
                createPortal(renderInput(index), container),
              )
            : initialInputs.map((_, index) => renderInput(index))}
        </div>
        {customSeparator &&
          separatorTarget &&
          createPortal(rangeSeparator, separatorTarget)}
        {presetTargets.map((target, index) =>
          presetLabels?.[index] != null
            ? createPortal(presetLabels[index], target)
            : null,
        )}
      </>
    );
  },
);

export const DateTimePicker = forwardRef<HTMLDivElement, DateTimePickerProps>(
  function DateTimePicker(
    {
      value,
      defaultValue,
      onChange,
      inputProps,
      defaultTime,
      showNow,
      presets,
      ...props
    },
    ref,
  ) {
    return (
      <PickerHost
        {...props}
        ref={ref}
        options={{
          value,
          defaultValue,
          input: inputOptions(inputProps),
          defaultTime,
          showNow,
          presets,
          onChange(next, text) {
            if (
              (next === null || typeof next === "string") &&
              typeof text === "string"
            ) {
              onChange?.(next, text);
            }
          },
        }}
      />
    );
  },
);

export const DateTimeRangePicker = forwardRef<
  HTMLDivElement,
  DateTimeRangePickerProps
>(function DateTimeRangePicker(
  {
    value,
    defaultValue,
    onChange,
    startInputProps,
    endInputProps,
    defaultTime,
    presets,
    ...props
  },
  ref,
) {
  return (
    <PickerHost
      {...props}
      ref={ref}
      options={{
        range: true,
        value,
        defaultValue,
        startInput: inputOptions(startInputProps),
        endInput: inputOptions(endInputProps),
        defaultTime,
        presets,
        onChange(next, text) {
          if (typeof next !== "string" && typeof text !== "string") {
            onChange?.(next, text);
          }
        },
      }}
    />
  );
});
