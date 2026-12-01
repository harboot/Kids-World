const assetId = /^[a-z][a-zA-Z0-9-]{0,47}$/;
const owns = (value, key) => Object.hasOwn(value, key);

function object(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !keys.includes(key))) {
    throw new Error(`Invalid ${label}.`);
  }
}

export function validateAiResponse(response, maxOperations) {
  object(response, ['version', 'message', 'operations', 'activeActionId'], 'response envelope');
  if (response.version !== 1 || typeof response.message !== 'string' ||
      !response.message.trim() || response.message.length > 500 ||
      !Array.isArray(response.operations) || response.operations.length > maxOperations) {
    throw new Error('Invalid response version, message, or operation count.');
  }
  if (owns(response, 'activeActionId') && response.activeActionId !== null &&
      (typeof response.activeActionId !== 'string' || !assetId.test(response.activeActionId))) {
    throw new Error('Invalid active action ID.');
  }
  for (const [index, operation] of response.operations.entries()) {
    const label = `operation ${index + 1}`;
    object(operation, ['operation', 'type', 'targetId', 'asset'], label);
    if (!['add', 'replace', 'remove'].includes(operation.operation) ||
        !['accessory', 'animation', 'character'].includes(operation.type)) throw new Error(`Invalid ${label} type.`);
    if (operation.type === 'character' && (operation.operation === 'add' || operation.targetId !== 'character-base' ||
        (operation.operation === 'replace' && operation.asset?.id !== 'character-base'))) throw new Error('Invalid character mutation target.');
    const adding = operation.operation === 'add';
    if (adding ? operation.targetId !== null :
      typeof operation.targetId !== 'string' || !assetId.test(operation.targetId)) {
      throw new Error(`Invalid ${label} target.`);
    }
    if (operation.operation === 'remove') {
      if (owns(operation, 'asset')) throw new Error('Remove operations must omit the asset.');
    } else if (!operation.asset || typeof operation.asset !== 'object' || Array.isArray(operation.asset) ||
      typeof operation.asset.id !== 'string' || !assetId.test(operation.asset.id)) {
      throw new Error(`Missing or invalid asset in ${label}.`);
    }
  }
  return response;
}
