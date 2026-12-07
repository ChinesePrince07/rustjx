# cargo-rustjx

Create a RustJX application with Rust and Bun installed:

```sh
cargo install cargo-rustjx --locked && cargo rustjx new
```

Press Enter to use the project name `my-app`, or pass a name with `cargo rustjx new my-app`. From the project directory, run `cargo rustjx dev` to install the frontend dependencies, build the React bundles and start the Rust server.

Edit `app/page.tsx` to change the home page. Restart `cargo rustjx dev` after edits.
