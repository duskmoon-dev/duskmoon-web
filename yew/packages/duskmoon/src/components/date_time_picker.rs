use std::{cell::RefCell, rc::Rc};

use js_sys::{Array, Reflect, JSON};
use serde_json::{json, Value};
use wasm_bindgen::{prelude::*, JsCast};
use web_sys::HtmlElement;
use yew::prelude::*;

/// A pair of committed values in the canonical format of the picker.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DateTimeRange {
    pub start: AttrValue,
    pub end: AttrValue,
}

impl DateTimeRange {
    pub fn new(start: impl Into<AttrValue>, end: impl Into<AttrValue>) -> Self {
        Self {
            start: start.into(),
            end: end.into(),
        }
    }

    pub(super) fn json(&self) -> Value {
        json!([self.start.as_str(), self.end.as_str()])
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum DateTimeRangePresetValue {
    Fixed(DateTimeRange),
    /// Whole local calendar days ending `days_ago` days before today.
    WholeDays {
        days: u32,
        days_ago: u32,
    },
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DateTimeRangePreset {
    pub label: AttrValue,
    pub value: DateTimeRangePresetValue,
}

impl DateTimeRangePreset {
    pub fn fixed(label: impl Into<AttrValue>, range: DateTimeRange) -> Self {
        Self {
            label: label.into(),
            value: DateTimeRangePresetValue::Fixed(range),
        }
    }

    pub fn whole_days(label: impl Into<AttrValue>, days: u32, days_ago: u32) -> Self {
        Self {
            label: label.into(),
            value: DateTimeRangePresetValue::WholeDays { days, days_ago },
        }
    }

    pub(super) fn json(&self) -> Value {
        let value = match &self.value {
            DateTimeRangePresetValue::Fixed(range) => range.json(),
            DateTimeRangePresetValue::WholeDays { days, days_ago } => {
                json!({ "days": days, "daysAgo": days_ago })
            }
        };
        json!({ "label": self.label.as_str(), "value": value })
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum DateTimePickerPrecision {
    Minute,
    #[default]
    Second,
}

impl DateTimePickerPrecision {
    pub(super) fn as_str(self) -> &'static str {
        match self {
            Self::Minute => "minute",
            Self::Second => "second",
        }
    }
}

/// Browser input identity, submission, and accessible labeling.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct DateTimePickerInput {
    pub id: Option<AttrValue>,
    pub name: Option<AttrValue>,
    pub form: Option<AttrValue>,
    pub label: Option<AttrValue>,
    pub placeholder: Option<AttrValue>,
    pub autocomplete: Option<AttrValue>,
    pub aria_describedby: Option<AttrValue>,
    pub aria_labelledby: Option<AttrValue>,
    pub required: bool,
}

impl DateTimePickerInput {
    pub(super) fn json(&self) -> Value {
        omit_missing(json!({
            "id": self.id.as_deref(),
            "name": self.name.as_deref(),
            "form": self.form.as_deref(),
            "label": self.label.as_deref(),
            "placeholder": self.placeholder.as_deref(),
            "autoComplete": self.autocomplete.as_deref(),
            "ariaDescribedBy": self.aria_describedby.as_deref(),
            "ariaLabelledBy": self.aria_labelledby.as_deref(),
            "required": self.required,
        }))
    }
}

#[derive(Clone, PartialEq, Properties)]
pub struct DateTimePickerProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_else(|| AttrValue::from("Date and time"))]
    pub label: AttrValue,
    /// Omit for uncontrolled mode. Use `Some(None)` for a controlled empty value.
    #[prop_or_default]
    pub value: Option<Option<AttrValue>>,
    #[prop_or_default]
    pub default_value: Option<AttrValue>,
    #[prop_or_default]
    pub on_change: Callback<Option<AttrValue>>,
    #[prop_or_default]
    pub input: DateTimePickerInput,
    #[prop_or_default]
    pub min: Option<AttrValue>,
    #[prop_or_default]
    pub max: Option<AttrValue>,
    #[prop_or_default]
    pub precision: DateTimePickerPrecision,
    #[prop_or_default]
    pub default_time: Option<AttrValue>,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or(true)]
    pub allow_clear: bool,
    #[prop_or_default]
    pub show_now: bool,
}

impl DateTimePickerProps {
    fn options(&self) -> Value {
        let mut options = omit_missing(json!({
            "label": self.label.as_str(),
            "defaultValue": self.default_value.as_deref(),
            "input": self.input.json(),
            "min": self.min.as_deref(),
            "max": self.max.as_deref(),
            "precision": self.precision.as_str(),
            "defaultTime": self.default_time.as_deref(),
            "disabled": self.disabled,
            "allowClear": self.allow_clear,
            "showNow": self.show_now,
        }));
        if let Some(value) = &self.value {
            options["value"] = json!(value.as_deref());
        }
        options
    }
}

#[derive(Clone, PartialEq, Properties)]
pub struct DateTimeRangePickerProps {
    #[prop_or_default]
    pub id: Option<AttrValue>,
    #[prop_or_default]
    pub class: Classes,
    #[prop_or_else(|| AttrValue::from("Date and time range"))]
    pub label: AttrValue,
    /// Omit for uncontrolled mode. Use `Some(None)` for a controlled empty range.
    #[prop_or_default]
    pub value: Option<Option<DateTimeRange>>,
    #[prop_or_default]
    pub default_value: Option<DateTimeRange>,
    #[prop_or_default]
    pub on_change: Callback<Option<DateTimeRange>>,
    #[prop_or_default]
    pub start_input: DateTimePickerInput,
    #[prop_or_default]
    pub end_input: DateTimePickerInput,
    #[prop_or_default]
    pub min: Option<AttrValue>,
    #[prop_or_default]
    pub max: Option<AttrValue>,
    #[prop_or_default]
    pub precision: DateTimePickerPrecision,
    #[prop_or_default]
    pub default_time: Option<(AttrValue, AttrValue)>,
    #[prop_or_default]
    pub disabled: bool,
    #[prop_or(true)]
    pub allow_clear: bool,
    #[prop_or_default]
    pub presets: Vec<DateTimeRangePreset>,
}

impl DateTimeRangePickerProps {
    fn options(&self) -> Value {
        let mut options = omit_missing(json!({
            "range": true,
            "label": self.label.as_str(),
            "defaultValue": self.default_value.as_ref().map(DateTimeRange::json),
            "startInput": self.start_input.json(),
            "endInput": self.end_input.json(),
            "min": self.min.as_deref(),
            "max": self.max.as_deref(),
            "precision": self.precision.as_str(),
            "defaultTime": self.default_time.as_ref().map(|(start, end)| [start.as_str(), end.as_str()]),
            "disabled": self.disabled,
            "allowClear": self.allow_clear,
            "presets": self.presets.iter().map(DateTimeRangePreset::json).collect::<Vec<_>>(),
        }));
        if let Some(value) = &self.value {
            options["value"] = value.as_ref().map_or(Value::Null, DateTimeRange::json);
        }
        options
    }
}

pub(super) fn omit_missing(mut options: Value) -> Value {
    if let Some(values) = options.as_object_mut() {
        values.retain(|_, value| !value.is_null());
    }
    options
}

#[wasm_bindgen]
extern "C" {
    type DateTimePickerController;

    #[wasm_bindgen(js_namespace = DuskmoonDateTimePicker, js_name = mountDateTimePicker, catch)]
    fn mount(host: &HtmlElement, options: &JsValue) -> Result<DateTimePickerController, JsValue>;

    #[wasm_bindgen(method, catch)]
    fn update(this: &DateTimePickerController, options: &JsValue) -> Result<(), JsValue>;

    #[wasm_bindgen(method)]
    fn destroy(this: &DateTimePickerController);
}

struct MountedPicker {
    controller: DateTimePickerController,
    on_change: Closure<dyn Fn(JsValue)>,
}

impl Drop for MountedPicker {
    fn drop(&mut self) {
        self.controller.destroy();
    }
}

fn js_options(options: &Value, on_change: &Closure<dyn Fn(JsValue)>) -> JsValue {
    let value = JSON::parse(&options.to_string()).expect("serialized picker options");
    Reflect::set(&value, &JsValue::from_str("onChange"), on_change.as_ref())
        .expect("writable picker options");
    value
}

fn mount_picker(
    host: &HtmlElement,
    options: &Value,
    callback: Rc<RefCell<Callback<JsValue>>>,
) -> Result<MountedPicker, JsValue> {
    let on_change = Closure::new(move |value: JsValue| {
        let callback = callback.borrow().clone();
        callback.emit(value);
    });
    let controller = mount(host, &js_options(options, &on_change))?;
    Ok(MountedPicker {
        controller,
        on_change,
    })
}

#[hook]
pub(super) fn use_date_time_picker(options: Value, on_change: Callback<JsValue>) -> NodeRef {
    let host = use_node_ref();
    let picker = use_mut_ref(|| None::<MountedPicker>);
    let callback = use_mut_ref(|| on_change.clone());
    *callback.borrow_mut() = on_change;

    {
        let picker = picker.clone();
        use_effect_with((), move |_| move || drop(picker.borrow_mut().take()));
    }
    {
        let host = host.clone();
        use_effect_with(options, move |options| {
            let mut picker = picker.borrow_mut();
            if let Some(picker) = picker.as_ref() {
                if let Err(error) = picker
                    .controller
                    .update(&js_options(options, &picker.on_change))
                {
                    log::error!("Updating the Duskmoon date-time picker failed: {error:?}");
                }
            } else if let Some(host) = host.cast::<HtmlElement>() {
                match mount_picker(&host, options, callback) {
                    Ok(mounted) => *picker = Some(mounted),
                    Err(error) => log::error!(
                        "Load @duskmoon-dev/core/date-time-picker before mounting Yew: {error:?}"
                    ),
                }
            }
        });
    }
    host
}

/// A local date and time picker using the matching Duskmoon Core browser module.
#[function_component(DateTimePicker)]
pub fn date_time_picker(props: &DateTimePickerProps) -> Html {
    let on_change = props.on_change.reform(single_value);
    let host = use_date_time_picker(props.options(), on_change);
    picker_host(host, &props.id, &props.class)
}

/// A date-time range picker with individually editable endpoints and quick ranges.
#[function_component(DateTimeRangePicker)]
pub fn date_time_range_picker(props: &DateTimeRangePickerProps) -> Html {
    let on_change = props.on_change.reform(range_value);
    let host = use_date_time_picker(props.options(), on_change);
    picker_host(host, &props.id, &props.class)
}

pub(super) fn picker_host(host: NodeRef, id: &Option<AttrValue>, class: &Classes) -> Html {
    html! { <div ref={host} id={id.clone()} class={classes!("dm-datetime-picker", class.clone())}></div> }
}

pub(super) fn single_value(value: JsValue) -> Option<AttrValue> {
    value.as_string().map(AttrValue::from)
}

pub(super) fn range_value(value: JsValue) -> Option<DateTimeRange> {
    if !Array::is_array(&value) {
        return None;
    }
    let range = value.unchecked_into::<Array>();
    Some(DateTimeRange::new(
        range.get(0).as_string()?,
        range.get(1).as_string()?,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distinguishes_controlled_empty_from_uncontrolled() {
        let props = yew::props! { DateTimePickerProps {} };
        assert!(props.options().get("value").is_none());

        let props = yew::props! { DateTimePickerProps { value: Some(None) } };
        assert_eq!(props.options().get("value"), Some(&Value::Null));
    }

    #[test]
    fn sends_native_form_names_and_both_preset_types() {
        let range = DateTimeRange::new("2026-11-29T09:30:00", "2026-11-29T16:00:00");
        let props = yew::props! {
            DateTimeRangePickerProps {
                default_value: Some(range.clone()),
                start_input: DateTimePickerInput { name: Some("start".into()), ..Default::default() },
                end_input: DateTimePickerInput { name: Some("end".into()), ..Default::default() },
                presets: vec![
                    DateTimeRangePreset::fixed("Scheduled", range),
                    DateTimeRangePreset::whole_days("Yesterday", 1, 1),
                ],
            }
        };
        let options = props.options();
        assert_eq!(options["startInput"]["name"], "start");
        assert_eq!(options["endInput"]["name"], "end");
        assert_eq!(options["presets"][0]["value"], options["defaultValue"]);
        assert_eq!(
            options["presets"][1]["value"],
            json!({ "days": 1, "daysAgo": 1 })
        );
    }
}
