"use strict";
// WeChat Mini Game and browser storage use the same string save format.
const runStorage = {
 getItem(key) {
   if (typeof wx !== "undefined" && typeof wx.getStorageSync === "function") return wx.getStorageSync(key) || null;
   return localStorage.getItem(key);
 },
 setItem(key, value) {
   if (typeof wx !== "undefined" && typeof wx.setStorageSync === "function") wx.setStorageSync(key,value);
   else localStorage.setItem(key,value);
 }
};
