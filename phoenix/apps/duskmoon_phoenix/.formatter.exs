[
  inputs:
    ["{mix,.formatter}.exs", "{config,test}/**/*.{ex,exs}"] ++
      (__DIR__
       |> Path.join("lib/**/*.{ex,exs}")
       |> Path.wildcard()
       |> Enum.map(&Path.relative_to(&1, __DIR__))
       # This exact managed snapshot must retain the design manifest's bytes.
       # scripts/icons/sync.mjs --check verifies it; handwritten files stay here.
       |> Enum.reject(&(&1 == "lib/duskmoon_phoenix/generated/icons.ex")))
]
