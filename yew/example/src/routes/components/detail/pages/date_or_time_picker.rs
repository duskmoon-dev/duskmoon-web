use crate::routes::components::catalog::ComponentSpec;
use crate::routes::components::detail::page::{ApiRow, ComponentPage};
use web_sys::{FormData, HtmlFormElement};
use yew::prelude::*;
use yew_duskmoon::{
    DateOnlyPicker, DateRangePicker, DateTimePickerInput, DateTimeRange, DateTimeRangePreset,
    TimePicker, TimeRangePicker,
};

const DATE_API: &[ApiRow] = &[
    ApiRow {
        prop: "value / default_value",
        ty: "Option<Option<AttrValue>> / Option<AttrValue>",
        default: "None",
        docs: "A YYYY-MM-DD date. Some(None) sets a controlled empty date.",
    },
    ApiRow {
        prop: "input",
        ty: "DateTimePickerInput",
        default: "default",
        docs: "Configure the accessible label, field name, and native form validation.",
    },
    ApiRow {
        prop: "min / max",
        ty: "Option<AttrValue>",
        default: "None / None",
        docs: "Inclusive calendar dates.",
    },
    ApiRow {
        prop: "on_change",
        ty: "Callback<Option<AttrValue>>",
        default: "noop",
        docs: "Receives the confirmed date or None on clear.",
    },
];

const TIME_API: &[ApiRow] = &[
    ApiRow {
        prop: "value / default_value",
        ty: "Option<Option<AttrValue>> / Option<AttrValue>",
        default: "None",
        docs: "An HH:mm:ss clock time. Some(None) sets a controlled empty time.",
    },
    ApiRow {
        prop: "format / use_12_hours",
        ty: "Option<AttrValue> / bool",
        default: "None / false",
        docs: "Set the display format or enable a 12-hour clock with AM and PM.",
    },
    ApiRow {
        prop: "precision",
        ty: "DateTimePickerPrecision",
        default: "Second",
        docs: "Show hours and minutes, or include seconds.",
    },
    ApiRow {
        prop: "on_change",
        ty: "Callback<Option<AttrValue>>",
        default: "noop",
        docs: "Receives a canonical HH:mm:ss value or None on clear.",
    },
];

const RANGE_API: &[ApiRow] = &[
    ApiRow {
        prop: "value / default_value",
        ty: "Option<Option<DateRange or TimeRange>> / Option<DateRange or TimeRange>",
        default: "None",
        docs: "A pair of independently editable endpoints in the picker's canonical format.",
    },
    ApiRow {
        prop: "start_input / end_input",
        ty: "DateTimePickerInput",
        default: "default",
        docs: "Independent field names, labels, and native validation.",
    },
    ApiRow {
        prop: "presets",
        ty: "Vec<DateTimeRangePreset>",
        default: "empty",
        docs: "Fixed pairs for both pickers. Date ranges also support whole-day rules.",
    },
    ApiRow {
        prop: "on_change",
        ty: "Callback<Option<DateRange or TimeRange>>",
        default: "noop",
        docs: "Apply emits the two endpoints together. Clear emits None.",
    },
];

pub fn date_page(spec: &'static ComponentSpec) -> ComponentPage {
    ComponentPage::without_color_variants(spec, date_usage, DATE_API, date_demo)
        .with_additional_api("DateRangePicker", RANGE_API)
}

pub fn time_page(spec: &'static ComponentSpec) -> ComponentPage {
    ComponentPage::without_color_variants(spec, time_usage, TIME_API, time_demo)
        .with_additional_api("TimeRangePicker", RANGE_API)
}

fn date_usage(_: &ComponentSpec) -> String {
    r#"use yew_duskmoon::{DateOnlyPicker, DateRange, DateRangePicker};

html! {
    <>
        <DateOnlyPicker label="Departure date" default_value="2026-11-29" />
        <DateRangePicker label="Travel dates"
            default_value={DateRange::new("2026-11-29", "2026-12-02")} />
    </>
}"#
    .to_owned()
}

fn time_usage(_: &ComponentSpec) -> String {
    r#"use yew_duskmoon::{TimePicker, TimeRange, TimeRangePicker};

html! {
    <>
        <TimePicker label="Opening time" default_value="09:30:00" use_12_hours={true} />
        <TimeRangePicker label="Office hours"
            default_value={TimeRange::new("09:30:00", "17:00:00")} />
    </>
}"#
    .to_owned()
}

fn date_demo(_: &ComponentSpec) -> Html {
    html! { <PickerDemo key="date" /> }
}

fn time_demo(_: &ComponentSpec) -> Html {
    html! { <PickerDemo key="time" clock={true} /> }
}

#[derive(Clone, PartialEq, Properties)]
struct PickerDemoProps {
    #[prop_or_default]
    clock: bool,
}

#[function_component(PickerDemo)]
fn picker_demo(props: &PickerDemoProps) -> Html {
    let (initial_start, initial_end) = if props.clock {
        ("09:30:00", "17:00:00")
    } else {
        ("2026-11-29", "2026-12-02")
    };
    let single = use_state(|| Some(AttrValue::from(initial_start)));
    let range = use_state(|| Some(DateTimeRange::new(initial_start, initial_end)));
    let submitted = use_state(|| None::<String>);

    let on_single_change = {
        let single = single.clone();
        Callback::from(move |value| single.set(value))
    };
    let on_range_change = {
        let range = range.clone();
        Callback::from(move |value| range.set(value))
    };
    let on_submit = {
        let submitted = submitted.clone();
        Callback::from(move |event: SubmitEvent| {
            event.prevent_default();
            let form: HtmlFormElement = event.target_unchecked_into();
            if let Ok(data) = FormData::new_with_form(&form) {
                let start = data.get("start").as_string().unwrap_or_default();
                let end = data.get("end").as_string().unwrap_or_default();
                submitted.set(Some(format!("{start} – {end}")));
            }
        })
    };
    let on_reset = {
        let range = range.clone();
        let submitted = submitted.clone();
        Callback::from(move |_: Event| {
            range.set(Some(DateTimeRange::new(initial_start, initial_end)));
            submitted.set(None);
        })
    };

    let (start_label, end_label) = if props.clock {
        ("Opening time", "Closing time")
    } else {
        ("Departure date", "Return date")
    };
    let start_input = DateTimePickerInput {
        name: Some("start".into()),
        label: Some(start_label.into()),
        required: true,
        ..Default::default()
    };
    let end_input = DateTimePickerInput {
        name: Some("end".into()),
        label: Some(end_label.into()),
        required: true,
        ..Default::default()
    };
    let range_text = range.as_ref().map_or_else(
        || "None".to_owned(),
        |range| format!("{} – {}", range.start, range.end),
    );

    html! {
        <div class="component-detail-demo-group">
            <section class="component-detail-demo-group">
                <h3>{ if props.clock { "12-hour clock" } else { "Single date" } }</h3>
                if props.clock {
                    <TimePicker
                        id="yew-time-single"
                        label="Opening time"
                        value={Some((*single).clone())}
                        on_change={on_single_change}
                        use_12_hours={true}
                    />
                } else {
                    <DateOnlyPicker
                        id="yew-date-single"
                        label="Departure date"
                        value={Some((*single).clone())}
                        on_change={on_single_change}
                        show_now={true}
                    />
                }
                <p>{ "Confirmed value " }
                    <output id="yew-picker-single-value">{ single.as_deref().unwrap_or("None") }</output>
                </p>
            </section>
            <form class="component-detail-demo-group" onsubmit={on_submit} onreset={on_reset}>
                <h3>{ if props.clock { "Time range" } else { "Date range" } }</h3>
                if props.clock {
                    <TimeRangePicker
                        id="yew-time-range"
                        label="Office hours"
                        value={Some((*range).clone())}
                        on_change={on_range_change}
                        {start_input}
                        {end_input}
                        presets={vec![DateTimeRangePreset::fixed("Office hours", DateTimeRange::new(initial_start, initial_end))]}
                    />
                } else {
                    <DateRangePicker
                        id="yew-date-range"
                        label="Travel dates"
                        value={Some((*range).clone())}
                        on_change={on_range_change}
                        {start_input}
                        {end_input}
                        presets={vec![DateTimeRangePreset::whole_days("7 days", 7, 0)]}
                    />
                }
                <p>{ "Confirmed range " }<output id="yew-picker-range-value">{ range_text }</output></p>
                <div class="space">
                    <button type="submit" class="btn btn-primary">{ "Submit range" }</button>
                    <button type="reset" class="btn btn-outline">{ "Reset" }</button>
                </div>
                <p>{ "Submitted form values " }
                    <output id="yew-picker-form-value">{ submitted.as_deref().unwrap_or("No submission yet") }</output>
                </p>
            </form>
        </div>
    }
}
