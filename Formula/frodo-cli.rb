class FrodoCli < Formula
  desc "Command-line interface to manage ForgeRock Identity Cloud"
  homepage "https://github.com/rockcarver/frodo-cli#readme"
  version "5.0.0"
  license "MIT"

  livecheck do
    url :stable
    regex(/^v?(\d+(?:\.\d+)+)$/i)
  end

  # Matches the "cli:" line of `frodo -v`, e.g. "cli: v4.16.0 (2026-09-30T00:10:51.195Z)".
  # Any number of digits per component, so 4.10.0 / 10.0.0 / 4.16.12 all match.
  CLI_VERSION_LINE = /^cli: v\d+\.\d+\.\d+/
  # Pre-release builds carry a "-suffix" directly on the version (e.g. v4.16.1-3).
  # Must not look past the version token: the build timestamp contains dashes too.
  CLI_PRERELEASE_LINE = /^cli: v\d+\.\d+\.\d+-\S+/

  on_macos do
    if Hardware::CPU.arm64?
      url "https://github.com/rockcarver/frodo-cli/releases/download/v5.0.0/frodo-macos-arm64-5.0.0.zip"
      sha256 "925712dfe05dc1b670da461bc6fd2843b7df9308d3bdae2348329289fb95d755"
    end
  end

  on_macos do
    if Hardware::CPU.intel?
      url "https://github.com/rockcarver/frodo-cli/releases/download/v5.0.0/frodo-macos-intel-5.0.0.zip"
      sha256 "e19bf1276376d0ba5c7add40e13de56de46099ca129ff23f54fbc3e7d505670c"
    end
  end

  on_linux do
    if Hardware::CPU.arm64?
      url "https://github.com/rockcarver/frodo-cli/releases/download/v5.0.0/frodo-linux-arm64-5.0.0.zip"
      sha256 "07e701dbfcea4293ba3281460ebb7da1d5eaa346f326e5887f178373bcb1e6a9"
    end
  end

  on_linux do
    if Hardware::CPU.intel?
      url "https://github.com/rockcarver/frodo-cli/releases/download/v5.0.0/frodo-linux-x64-5.0.0.zip"
      sha256 "7f9d2a60ca584d339c22440309dd48386c41b94c1343855c5e62ff86610c4cc4"
    end
  end
  def pre_install_guard
    if File.exist?("#{HOMEBREW_PREFIX}/bin/frodo") &&
       `#{HOMEBREW_PREFIX}/bin/frodo -v` =~ CLI_PRERELEASE_LINE
      odie "frodo-cli next/latest/unstable pre-release already installed, run 'brew uninstall frodo-cli-next' first and then re-install this."
    end
  end

  def install
    pre_install_guard
    # The pipeline builds, tests, signs and notarizes the binary in the
    # release zip - install exactly that artifact instead of building a
    # second, untested binary from source on the user's machine.
    bin.install "frodo"
  end

  test do
    output = shell_output("#{bin}/frodo -v")
    assert_match CLI_VERSION_LINE, output
    shell_output("#{bin}/frodo -h 2>/dev/null")
  end
end
