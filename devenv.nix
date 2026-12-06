{ pkgs, lib, config, inputs, ... }:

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
}
