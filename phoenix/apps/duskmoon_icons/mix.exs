defmodule Duskmoon.Icons.MixProject do
  use Mix.Project

  @source_url "https://github.com/duskmoon-dev/duskmoon-web"
  @version __DIR__ |> Path.join("VERSION") |> File.read!() |> String.trim()

  def project do
    [
      app: :duskmoon_icons,
      version: @version,
      elixir: ">= 1.18.0",
      name: "Duskmoon Icons",
      description: "Original Duskmoon SVG icons, Phoenix components and catalog lookup",
      package: [
        maintainers: ["Jonathan Gao"],
        licenses: ["MIT", "CC-BY-NC-ND-4.0"],
        files: ~w(lib LICENSE ICON-LICENSE.md mix.exs README.md VERSION),
        links: %{
          "GitHub" => @source_url <> "/tree/main/phoenix/apps/duskmoon_icons",
          "Icon atlas" => "https://duskmoon-dev.github.io/design/icons/"
        }
      ],
      docs: [main: "Duskmoon.Icons", source_url: @source_url, source_ref: "v#{@version}"],
      deps: [
        {:phoenix_html, "~> 4.4"},
        {:phoenix_live_view, "~> 1.2"},
        {:telemetry, "~> 1.0"},
        {:ex_doc, "~> 0.40", only: :dev, runtime: false}
      ]
    ]
  end

  def application, do: [extra_applications: [:logger]]
end
