defmodule DuskmoonStorybook.MixProject do
  use Mix.Project

  @version "0.0.0"

  def project do
    [
      app: :duskmoon_storybook,
      version: @version,
      build_path: "../../_build",
      config_path: "../../config/config.exs",
      deps_path: "../../deps",
      lockfile: "../../mix.lock",
      elixir: ">= 1.18.0",
      compilers: Mix.compilers() ++ [:hologram],
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      aliases: aliases(),
      deps: deps(),
      listeners: [Phoenix.CodeReloader]
    ]
  end

  # Configuration for the OTP application.
  #
  # Type `mix help compile.app` for more information.
  def application do
    [
      mod: {DuskmoonStorybook.Application, []},
      extra_applications: [:logger, :runtime_tools]
    ]
  end

  # Specifies which paths to compile per environment.
  defp elixirc_paths(:test), do: ["lib", "test/support", "storybook", "hologram"]
  defp elixirc_paths(_), do: ["lib", "storybook", "hologram"]

  # Specifies your project dependencies.
  #
  # Type `mix help deps` for examples and options.
  defp deps do
    [
      {:phoenix, ">= 1.8.18 and < 2.0.0"},
      {:phoenix_html, "~> 4.4"},
      {:phoenix_live_reload, "~> 1.7", only: :dev},
      {:phoenix_live_view, ">= 1.2.17 and < 2.0.0"},
      {:phoenix_storybook, "~> 1.5"},
      {:phoenix_live_dashboard, "~> 0.9"},
      {:phoenix_pubsub, "~> 2.4"},
      {:lazy_html, "~> 0.1"},
      {:duskmoon_bundler_runtime, "~> 10.0"},
      # TODO(upstream): duskmoon-dev/duskmoon-bundler#59 — adopt a cohort that accepts Plug 1.21.
      {:duskmoon_bundler, "~> 10.0", runtime: Mix.env() in [:dev, :test]},
      {:duskmoon_hologram, "~> 10.0"},
      {:telemetry_metrics, "~> 1.2"},
      {:telemetry_poller, "~> 1.3"},
      {:gettext, "~> 1.0"},
      {:duskmoon_phoenix, in_umbrella: true},
      {:jason, "~> 1.4"},
      {:gaoxy_http, "~> 0.16.7"}
    ]
  end

  # Aliases are shortcuts or tasks specific to the current project.
  #
  # See the documentation for `Mix` for more info on aliases.
  defp aliases do
    [
      setup: ["deps.get"]
    ]
  end
end
