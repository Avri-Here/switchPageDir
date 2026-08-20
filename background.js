/*jslint indent: 2*/
/*global chrome*/
'use strict';

const isEnabled = async (name) => (await chrome.storage.local.get(name))[name] === 'true';

// Injected into the page: chrome.scripting serializes the source, so this must
// not reference anything outside itself.
const switchDirection = (wholePage) => {
  let element = wholePage ? document.body : document.activeElement;
  if (!wholePage) {
    const elementType = element.nodeName.toLowerCase();
    if (elementType === 'iframe') {
      return;
    }
    if (element.isContentEditable) {
      const node = document.getSelection().anchorNode;
      element = (node.nodeType === 3 ? node.parentNode : node);
    } else if (elementType !== 'input' && elementType !== 'textarea') {
      return;
    }
  }
  const current = window.getComputedStyle(element, null).getPropertyValue('direction');
  element.removeAttribute('dir');
  element.style.setProperty('direction', current === 'rtl' ? 'ltr' : 'rtl', 'important');
};

const inject = (tabId, wholePage) => chrome.scripting.executeScript({
  target: { tabId, allFrames: true },
  func: switchDirection,
  args: [wholePage]
});

const rebuildMenus = async () => {
  await chrome.contextMenus.removeAll();
  if (await isEnabled('pageSwitch')) {
    chrome.contextMenus.create({
      id: 'pageSwitch',
      title: chrome.i18n.getMessage('pageSwitchButton'),
      contexts: ['page']
    });
  }
  if (await isEnabled('simpleSwitch')) {
    chrome.contextMenus.create({
      id: 'simpleSwitch',
      title: chrome.i18n.getMessage('simpleSwitchButton'),
      contexts: ['editable']
    });
  }
};

// Serialized: onInstalled and storage.onChanged can both trigger a rebuild, and
// an interleaved create() after removeAll() throws "duplicate id".
let menuQueue = Promise.resolve();
const buildMenus = () => {
  menuQueue = menuQueue.then(rebuildMenus, rebuildMenus);
  return menuQueue;
};

// --- listeners: must be registered synchronously on every worker start ---

chrome.runtime.onInstalled.addListener(async () => {
  if (!(await isEnabled('isInitialized'))) {
    await chrome.storage.local.set({
      isInitialized: 'true',
      simpleSwitch: 'true',
      pageSwitch: 'false',
      ctrlShiftXSwitch: 'false'
    });
  }
  await buildMenus();
});

chrome.runtime.onStartup.addListener(buildMenus);

chrome.storage.onChanged.addListener((changes) => {
  if (changes.pageSwitch || changes.simpleSwitch) {
    buildMenus();
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  inject(tab.id, info.menuItemId === 'pageSwitch');
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === 'switchDirection' && await isEnabled('ctrlShiftXSwitch')) {
    inject(tab.id, false);
  }
});
