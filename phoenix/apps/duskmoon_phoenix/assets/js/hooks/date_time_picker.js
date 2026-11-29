import { mountDateTimePicker } from "@duskmoon-dev/core/date-time-picker";

function readOptions(serialized) {
  const { value, ...options } = JSON.parse(serialized);
  return { ...options, defaultValue: value };
}

function sameValue(left, right) {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left[0] === right[0] && left[1] === right[1];
  }
  return left === right;
}

export const DuskmoonDateTimePicker = {
  mounted() {
    this.renderer = this.el.querySelector(":scope > [data-dm-datetime-renderer]");
    this.pickerConfig = this.el.dataset.dmDatetimeOptions;
    this.pickerOptions = readOptions(this.pickerConfig);
    this.pickerController = mountDateTimePicker(this.renderer, this.pickerOptions);
  },

  updated() {
    const config = this.el.dataset.dmDatetimeOptions;
    if (config === this.pickerConfig) return;

    const options = readOptions(config);
    const serverValueChanged = !sameValue(
      this.pickerOptions.defaultValue,
      options.defaultValue,
    );

    if (serverValueChanged && !sameValue(this.pickerController.value, options.defaultValue)) {
      const document = this.renderer.ownerDocument;
      const active = document.activeElement;
      const focusId = this.renderer.contains(active) ? active.id : null;
      this.pickerController.destroy();
      this.pickerController = mountDateTimePicker(this.renderer, options);
      if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
    } else {
      this.pickerController.update(options);
    }

    this.pickerConfig = config;
    this.pickerOptions = options;
  },

  destroyed() {
    this.pickerController.destroy();
  },
};
