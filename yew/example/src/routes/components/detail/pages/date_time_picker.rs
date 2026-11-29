use crate::routes::components::catalog::ComponentSpec;
use crate::routes::components::detail::page::{ApiRow, ComponentPage};
use web_sys::{FormData, HtmlFormElement};
use yew::prelude::*;
use yew_duskmoon::{
    DateTimePicker, DateTimePickerInput, DateTimeRange, DateTimeRangePicker, DateTimeRangePreset,
};

const PICKER_API: &[ApiRow] = &[
    ApiRow {
        prop: "label",
        ty: "AttrValue",
        default: "Date and time",
        docs: "An accessible label for the picker and its calendar dialog.",
    },
    ApiRow {
        prop: "value / default_value",
        ty: "Option<Option<AttrValue>> / Option<AttrValue>",
        default: "None",
        docs: "A YYYY-MM-DDTHH:mm:ss local date-time. Use Some(None) for a controlled empty value.",
    },
    ApiRow {
        prop: "input",
        ty: "DateTimePickerInput",
        default: "default",
        docs: "Input name, form, label, ID, placeholder, autocomplete and required state.",
    },
    ApiRow {
        prop: "precision / min / max",
        ty: "DateTimePickerPrecision / Option<AttrValue>",
        default: "Second / None / None",
        docs: "Minute or second precision and inclusive local date-time boundaries.",
    },
    ApiRow {
        prop: "on_change",
        ty: "Callback<Option<AttrValue>>",
        default: "noop",
        docs: "Receives a confirmed local date-time or None on clear.",
    },
];

const RANGE_API: &[ApiRow] = &[
    ApiRow {
        prop: "value / default_value",
        ty: "Option<Option<DateTimeRange>> / Option<DateTimeRange>",
        default: "None",
        docs: "A complete ordered pair with separately editable start and end timestamps.",
    },
    ApiRow {
        prop: "start_input / end_input",
        ty: "DateTimePickerInput",
        default: "default",
        docs: "Independent accessible labels and separate native form names.",
    },
    ApiRow {
        prop: "presets",
        ty: "Vec<DateTimeRangePreset>",
        default: "empty",
        docs: "Fixed or relative whole-day ranges. Apply confirms the chosen range.",
    },
    ApiRow {
        prop: "on_change",
        ty: "Callback<Option<DateTimeRange>>",
        default: "noop",
        docs: "Receives the confirmed range together, or None on clear.",
    },
];

pub fn page(spec: &'static ComponentSpec) -> ComponentPage {
    ComponentPage::without_color_variants(spec, usage, PICKER_API, demo)
        .with_additional_api("DateTimeRangePicker", RANGE_API)
}

fn usage(_: &ComponentSpec) -> String {
    r#"use yew_duskmoon::{DateTimePicker, DateTimeRangePicker, DateTimeRangePreset};

html! {
    <>
        <DateTimePicker label="Starts at" default_value="2026-11-29T09:30:00" show_now={true} />
        <DateTimeRangePicker label="Activity range" presets={vec![
            DateTimeRangePreset::whole_days("7 days", 7, 0),
            DateTimeRangePreset::whole_days("Yesterday", 1, 1),
            DateTimeRangePreset::whole_days("Today", 1, 0),
        ]} />
    </>
}"#
    .to_owned()
}

fn demo(_: &ComponentSpec) -> Html {
    html! { <PickerDemo /> }
}

#[function_component(PickerDemo)]
fn picker_demo() -> Html {
    let single = use_state(|| Some(AttrValue::from("2026-11-29T09:30:00")));
    let range = use_state(|| None::<DateTimeRange>);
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
            range.set(None);
            submitted.set(None);
        })
    };

    let mut presets = [100, 30, 15, 7, 3]
        .into_iter()
        .map(|days| DateTimeRangePreset::whole_days(format!("{days} days"), days, 0))
        .collect::<Vec<_>>();
    presets.push(DateTimeRangePreset::whole_days("Yesterday", 1, 1));
    presets.push(DateTimeRangePreset::whole_days("Today", 1, 0));

    let range_text = range.as_ref().map_or_else(
        || "None".to_owned(),
        |range| format!("{} – {}", range.start, range.end),
    );

    html! {
        <div class="component-detail-demo-group">
            <section>
                <h3>{ "Single date and time" }</h3>
                <DateTimePicker
                    id="yew-date-time-single"
                    label="Starts at"
                    value={Some((*single).clone())}
                    on_change={on_single_change}
                    show_now={true}
                />
                <p>{ "Confirmed value " }
                    <output id="yew-date-time-value">{ single.as_deref().unwrap_or("None") }</output>
                </p>
            </section>
            <form class="component-detail-demo-group" onsubmit={on_submit} onreset={on_reset}>
                <div>
                    <h3>{ "Quick ranges" }</h3>
                    <p>{ "The numbered ranges include today. Apply confirms both local calendar endpoints." }</p>
                </div>
                <DateTimeRangePicker
                    id="yew-date-time-range"
                    label="Activity range"
                    start_input={DateTimePickerInput { name: Some("start".into()), ..Default::default() }}
                    end_input={DateTimePickerInput { name: Some("end".into()), ..Default::default() }}
                    {presets}
                    on_change={on_range_change}
                />
                <p>{ "Confirmed range " }<output id="yew-range-value">{ range_text }</output></p>
                <div class="space">
                    <button type="submit" class="btn btn-primary">{ "Submit range" }</button>
                    <button type="reset" class="btn btn-outline">{ "Reset" }</button>
                </div>
                <p>{ "Submitted form values " }
                    <output id="yew-range-form-value">{ submitted.as_deref().unwrap_or("No submission yet") }</output>
                </p>
            </form>
        </div>
    }
}
