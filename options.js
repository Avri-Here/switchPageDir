/*jslint indent: 2*/
/*global chrome, document*/
(async () => {
  'use strict';
  const loadOptionByName = async (optionName) => {
    const result = await chrome.storage.local.get(optionName);
    return result[optionName] === 'true';
  };

  const saveOptionByName = async (optionName, value) => {
    await chrome.storage.local.set({ [optionName]: value.toString() });
  };

  const refreshBackgroundPage = async () => {
    await chrome.contextMenus.removeAll();
    chrome.runtime.reload();
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const options = document.getElementsByTagName('input');
    for (const x of options) {
      x.checked = await loadOptionByName(x.id);
      x.onchange = async () => {
        await saveOptionByName(x.id, x.checked);
        await refreshBackgroundPage();
      };
    }
  });
})();