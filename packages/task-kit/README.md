# @wecog/task-kit

The Task Kit every Task uses for timing, recording Trials, finishing Blocks, the seed and its context, so Tasks hold no saving logic of their own.

Right now it is an empty stub.

## Applies

ADRs 0003, 0010, 0011, 0013. Specs: task-contract, timing.

## Do not

- Use React. This package is plain TypeScript.
- Talk to the network. The Session Client in the Host sends the data.
- Import anything but `@wecog/shared`.
