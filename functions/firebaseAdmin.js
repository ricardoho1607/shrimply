const { getApps, initializeApp } = require("firebase-admin/app");
const { FieldValue, Timestamp, getFirestore } = require("firebase-admin/firestore");

const firestore = Object.assign(() => getFirestore(), {
  FieldValue,
  Timestamp,
});

let authModule;
let storageModule;

module.exports = {
  auth: () => (authModule ||= require("firebase-admin/auth")).getAuth(),
  firestore,
  initializeApp: () => getApps()[0] || initializeApp(),
  storage: () => (storageModule ||= require("firebase-admin/storage")).getStorage(),
};
