# @wecog/session-client

The Session Client: plain TypeScript in the Host that buffers, sends and confirms a StepRun's data and reports its state to the interface.

Right now it is an empty stub.

## Applies

ADRs 0013, 0014, 0015. Spec: reliability.

## Do not

- Use React. The Participant app wraps it for the interface.
- Release progress before the server confirms the data (ADR 0014).
