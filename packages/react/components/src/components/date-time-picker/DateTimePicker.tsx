import {
  mountDateTimePicker,
  type DateTimePickerController,
  type DateTimePickerInputOptions,
  type DateTimePickerOptions,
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
    label: input?.["aria-label"],
    ariaLabelledBy: input?.["aria-labelledby"],
    ariaDescribedBy: input?.["aria-describedby"],
    ariaInvalid:
      input?.["aria-invalid"] === true || input?.["aria-invalid"] === "true",
  };
}

const nativeInputAttributes = {
  title: "title",
  inputMode: "inputmode",
  list: "list",
  maxLength: "maxlength",
  minLength: "minlength",
  pattern: "pattern",
  spellCheck: "spellcheck",
  tabIndex: "tabindex",
  "aria-details": "aria-details",
  "aria-errormessage": "aria-errormessage",
} as const;

function syncNativeInputAttributes(
  host: HTMLElement,
  inputs: readonly (LegacyInputProps | undefined)[],
  managed: WeakMap<HTMLElement, string[]>,
) {
  for (const [index, input] of inputs.entries()) {
    const field = host.querySelector<HTMLInputElement>(
      `[data-input="${index}"]`,
    );
    if (!field) continue;

    const attributes = new Map<string, string>();
    for (const [key, value] of Object.entries(input ?? {})) {
      const name =
        nativeInputAttributes[key as keyof typeof nativeInputAttributes] ??
        (key.startsWith("data-") && key !== "data-input" ? key : undefined);
      if (
        name &&
        (typeof value === "string" ||
          typeof value === "number" ||
          typeof value === "boolean")
      )
        attributes.set(name, String(value));
    }
    for (const name of managed.get(field) ?? [])
      if (!attributes.has(name)) field.removeAttribute(name);
    for (const [name, value] of attributes) field.setAttribute(name, value);
    managed.set(field, [...attributes.keys()]);
  }
}

interface PickerHostProps extends DateTimePickerBaseProps {
  options: DateTimePickerOptions;
  legacyInputs?: readonly (LegacyInputProps | undefined)[];
  rangeSeparator?: ReactNode;
  onInputBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onInputFocus?: (event: FocusEvent<HTMLInputElement>) => void;
}

export const PickerHost = forwardRef<HTMLDivElement, PickerHostProps>(
  function PickerHost(
    {
      options,
      legacyInputs,
      rangeSeparator,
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
    const managedInputAttributes = useRef(new WeakMap<HTMLElement, string[]>());
    const [separatorTarget, setSeparatorTarget] = useState<HTMLElement | null>(
      null,
    );
    const customSeparator =
      rangeSeparator !== undefined && typeof rangeSeparator !== "string";
    useImperativeHandle(ref, () => hostRef.current!, []);

    useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) return;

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
        onOpenChange,
      };
      if (rangeSeparator !== undefined) {
        nextOptions.separator =
          typeof rangeSeparator === "string" ? rangeSeparator : "";
      }

      if (controller.current) controller.current.update(nextOptions);
      else controller.current = mountDateTimePicker(host, nextOptions);
      if (legacyInputs)
        syncNativeInputAttributes(
          host,
          legacyInputs,
          managedInputAttributes.current,
        );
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

    function inputFocusHandler(
      listener: PickerHostProps["onInputFocus"],
      event: FocusEvent<HTMLDivElement>,
    ) {
      const target = event.target;
      if (
        !(target instanceof HTMLInputElement) ||
        !target.hasAttribute("data-input")
      )
        return;

      const currentTarget = event.currentTarget;
      const inputEvent = event as FocusEvent<HTMLInputElement, Element>;
      inputEvent.currentTarget = target;
      try {
        listener?.(inputEvent);
      } finally {
        event.currentTarget = currentTarget;
      }
    }

    return (
      <>
        <div
          {...props}
          ref={hostRef}
          className={
            className ? `dm-datetime-picker ${className}` : "dm-datetime-picker"
          }
          onFocus={
            onInputFocus
              ? (event) => inputFocusHandler(onInputFocus, event)
              : props.onFocus
          }
          onBlur={
            onInputBlur
              ? (event) => inputFocusHandler(onInputBlur, event)
              : props.onBlur
          }
        />
        {customSeparator &&
          separatorTarget &&
          createPortal(rangeSeparator, separatorTarget)}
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
