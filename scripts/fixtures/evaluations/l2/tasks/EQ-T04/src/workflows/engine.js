/**
 * Minimal workflow engine used by the fixture. A workflow is a list of
 * single-purpose steps; when a later step throws, every completed step is
 * compensated in reverse order.
 */
export function createStep(name, invoke, compensate) {
  return { name, invoke, compensate };
}

export async function runWorkflow(name, steps, input, context) {
  const completed = [];
  let value = input;
  try {
    for (const step of steps) {
      value = await step.invoke(value, context);
      completed.push({ step, value });
    }
    return value;
  } catch (error) {
    for (const { step, value: result } of completed.reverse()) {
      if (!step.compensate) continue;
      try {
        await step.compensate(result, context);
      } catch (compensationError) {
        error.compensationErrors = [...(error.compensationErrors ?? []), compensationError];
      }
    }
    error.workflow = name;
    throw error;
  }
}
