use wasm_bindgen::{prelude::*, JsCast};
use web_sys::Element;
use yew::Callback;

#[wasm_bindgen(module = "/js/data-grid.js")]
extern "C" {
    type Handle;
    #[wasm_bindgen(js_name=mountGrid,catch)]
    fn mount(
        viewport: &Element,
        probe: &Element,
        initial: &str,
        model: &JsValue,
        event: &JsValue,
    ) -> Result<Handle, JsValue>;
    #[wasm_bindgen(method, catch)]
    fn update(this: &Handle, patch: &str) -> Result<(), JsValue>;
    #[wasm_bindgen(method, catch)]
    fn act(this: &Handle, action: &str) -> Result<(), JsValue>;
    #[wasm_bindgen(method, catch)]
    fn key(this: &Handle, query: &str) -> Result<String, JsValue>;
    #[wasm_bindgen(method)]
    fn destroy(this: &Handle);
}

pub(super) struct Bridge {
    handle: Handle,
    _model: Closure<dyn Fn(String)>,
    _event: Closure<dyn Fn(String)>,
}
impl Bridge {
    pub fn new(
        viewport: &Element,
        probe: &Element,
        initial: &str,
        model: Callback<String>,
        event: Callback<String>,
    ) -> Result<Self, String> {
        let model = Closure::wrap(Box::new(move |s| model.emit(s)) as Box<dyn Fn(String)>);
        let event = Closure::wrap(Box::new(move |s| event.emit(s)) as Box<dyn Fn(String)>);
        let handle = mount(viewport, probe, initial, model.as_ref(), event.as_ref())
            .map_err(|e| format!("{e:?}"))?;
        Ok(Self {
            handle,
            _model: model,
            _event: event,
        })
    }
    pub fn patch(&self, value: &str) -> Result<(), String> {
        self.handle.update(value).map_err(|e| format!("{e:?}"))
    }
    pub fn query_key(&self, query: &str) -> Option<String> {
        self.handle.key(query).ok()
    }
    pub fn action(&self, value: &str) -> Result<(), String> {
        self.handle.act(value).map_err(|e| format!("{e:?}"))
    }
}
impl Drop for Bridge {
    fn drop(&mut self) {
        self.handle.destroy()
    }
}
