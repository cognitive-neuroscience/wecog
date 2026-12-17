# tasks

One package per Task (`stroop`, `consent`, `info-display`), each built into a Bundle. None exist yet. Add each as `tasks/<name>`. The workspace already picks up `tasks/*`.

## Applies

ADRs 0003, 0004, 0007, 0010, 0012, 0013. Specs: task-contract, timing.

## Do not

- Depend on anything but `@wecog/task-kit` and `@wecog/shared`.
- Import an app, talk to the network or use React.
