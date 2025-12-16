/*jslint indent: 2*/
/*global chrome*/
(async () => {
  'use strict';
  const loadOption = async (optionName) => {
    const result = await chrome.storage.local.get(optionName);
    return result[optionName] === 'true';
  };

  const saveOption = async (optionName, value) => {
    await chrome.storage.local.set({ [optionName]: value.toString() });
  };

  if (!(await loadOption('isInitialized'))) {
    await saveOption('isInitialized', true);
    await saveOption('simpleSwitch', true);
    await saveOption('pageSwitch', false);
    await saveOption('ctrlShiftXSwitch', false);
  }

  const pageSwitchEnabled = await loadOption('pageSwitch');
  const simpleSwitchEnabled = await loadOption('simpleSwitch');
  const ctrlShiftXSwitchEnabled = await loadOption('ctrlShiftXSwitch');

  const removeAllContextMenus = async () => await new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => {
      // ignore "no such item" / other non-fatal startup races
      resolve();
    });
  });

  const createContextMenu = async (createProperties) => await new Promise((resolve) => {
    chrome.contextMenus.create(createProperties, () => {
      // ignore duplicates / transient errors; menu is non-critical
      resolve();
    });
  });

  // Ensure we don't try to create duplicate menu item ids when the background context reloads.
  await removeAllContextMenus();

  if (pageSwitchEnabled) {
    await createContextMenu({
      id: 'pageSwitch',
      title: chrome.i18n.getMessage('pageSwitchButton'),
      contexts: ['page']
    });
  }

  if (simpleSwitchEnabled) {
    await createContextMenu({
      id: 'simpleSwitch',
      title: chrome.i18n.getMessage('simpleSwitchButton'),
      contexts: ['editable']
    });
  }

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'pageSwitch') {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => {
          const switchDirection = (element, dir) => {
            let node, currentDirection, elementType;
            if (element === undefined) {
              element = window.document.activeElement;
              elementType = element.nodeName.toLowerCase();
              if (elementType === 'iframe') {
                return;
              }
              if (element.isContentEditable) {
                node = window.document.getSelection().anchorNode;
                element = (node.nodeType === 3 ? node.parentNode : node);
              } else if (elementType !== 'input' && elementType !== 'textarea') {
                return;
              }
            }
            if (dir === undefined) {
              currentDirection = window.getComputedStyle(element, null).getPropertyValue("direction");
              element.removeAttribute('dir');
              if (currentDirection === 'rtl') {
                dir = 'ltr';
              } else {
                dir = 'rtl';
              }
            }
            element.style.setProperty('direction', dir, 'important');
          };
          switchDirection(document.body);
        }
      });
    } else if (info.menuItemId === 'simpleSwitch') {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => {
          const switchDirection = (element, dir) => {
            let node, currentDirection, elementType;
            if (element === undefined) {
              element = window.document.activeElement;
              elementType = element.nodeName.toLowerCase();
              if (elementType === 'iframe') {
                return;
              }
              if (element.isContentEditable) {
                node = window.document.getSelection().anchorNode;
                element = (node.nodeType === 3 ? node.parentNode : node);
              } else if (elementType !== 'input' && elementType !== 'textarea') {
                return;
              }
            }
            if (dir === undefined) {
              currentDirection = window.getComputedStyle(element, null).getPropertyValue("direction");
              element.removeAttribute('dir');
              if (currentDirection === 'rtl') {
                dir = 'ltr';
              } else {
                dir = 'rtl';
              }
            }
            element.style.setProperty('direction', dir, 'important');
          };
          switchDirection();
        }
      });
    }
  });

  if (ctrlShiftXSwitchEnabled) {
    chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
      if (changeInfo.status === 'complete') {
        await chrome.scripting.executeScript({
          target: { tabId: tabId, allFrames: true },
          func: () => {
            const switchDirection = (element, dir) => {
              let node, currentDirection, elementType;
              if (element === undefined) {
                element = window.document.activeElement;
                elementType = element.nodeName.toLowerCase();
                if (elementType === 'iframe') {
                  return;
                }
                if (element.isContentEditable) {
                  node = window.document.getSelection().anchorNode;
                  element = (node.nodeType === 3 ? node.parentNode : node);
                } else if (elementType !== 'input' && elementType !== 'textarea') {
                  return;
                }
              }
              if (dir === undefined) {
                currentDirection = window.getComputedStyle(element, null).getPropertyValue("direction");
                element.removeAttribute('dir');
                if (currentDirection === 'rtl') {
                  dir = 'ltr';
                } else {
                  dir = 'rtl';
                }
              }
              element.style.setProperty('direction', dir, 'important');
            };
            window.addEventListener('keyup', (event) => {
              const modifier = event.ctrlKey || event.metaKey;
              if (modifier && event.shiftKey && event.keyCode === 88) {
                switchDirection();
              }
            }, false);
          }
        });
      }
    });
  }
})();