{
  pkgs,
  lib,
  config,
  inputs,
  ...
}:

{
  languages = {
    javascript = {
      enable = true;
      package = pkgs.nodejs_26;
      pnpm = {
        enable = true;
        install.enable = true;
      };
    };
  };

  packages = [
    pkgs.git
    pkgs.gh
    pkgs.jq
    pkgs.knope # change files and releases: knope.toml
  ];

  # One command formats every file in the repository: `treefmt`.
  # CI runs `treefmt --ci`, which fails if anything is not formatted.
  treefmt = {
    enable = true;
    config = {
      # The tree root is the nearest folder above the current one with a
      # devenv.nix, not a fixed path, so treefmt formats the worktree you are in.
      projectRootFile = "devenv.nix";
      # By default, lock files, LICENSE and .gitignore are left out.
      settings.global.excludes = [
        ".envrc"
        "pnpm-lock.yaml"
        "packages/*/LICENSE"
      ];
      programs = {
        nixfmt.enable = true;
        taplo.enable = true;
        prettier.enable = true; # its settings are in .prettierrc.json
      };
    };
  };

  # By default, devenv formats the whole tree every time the shell starts. That
  # changes files when no one asked, and keeps unformatted code hidden from
  # `treefmt --ci` in CI. So it is off; run `treefmt` yourself.
  tasks."devenv:treefmt:run".before = lib.mkForce [ ];
}
