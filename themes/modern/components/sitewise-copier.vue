<template>
  <div class="space-y-6">
    <div
      class="bg-white p-6 rounded-lg border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 transition-all hover:border-gray-200">
      <div class="flex items-center gap-4">
        <div
          class="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
          <i class="fa fa-copy text-lg"></i>
        </div>
        <div>
          <p class="text-xs text-gray-500 font-bold">Select the site to migrate data from</p>
          <p class="text-xs text-gray-500 font-bold mt-2">
            <select
              class="bg-white border border-gray-200 text-gray-700 text-sm rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 block w-full px-5 py-3 outline-none transition-all shadow-sm cursor-pointer hover:border-blue-300 font-bold"
              @change="getBySite()" v-model="currentSite">
              <option value="">Select a Site</option>
              <option v-for="site in allSites" :key="site.id" :value="site.id">
                {{ getLabel(site) }}
              </option>
            </select>
          </p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-lg border border-gray-100 overflow-hidden min-h-[400px] p-2">
      <SiteWiseData ref="siteWiseComponent" :data-message="dataMessage" :data-site-data="JSON.stringify(siteData)"
        :data-all-data="JSON.stringify(allData)" :data-current-key="currentKey" :data-site-id="siteId"
        :data-default-action-for-save="doAction" :data-alert-css="dataAlertCss">
      </SiteWiseData>
    </div>
      <!-- Remove selected: its own confirm, separate from the list-row delete popup -->
    <modal-box ref="removeBox" :data-show-footer="true" :data-show-modal="false" @on-close="confirmRemove">
      <template v-slot:title>Remove from this site?</template>
      <template v-slot:content>
        <p class="text-red-600 font-medium">
          This permanently deletes {{ pendingRemove.items.length }} {{ pendingRemove.items.length === 1 ? "record" : "records" }} from this site. It can't be undone.
        </p>
        <ul class="mt-3 list-disc pl-5 text-sm text-gray-700 overflow-auto" style="max-height: 12rem">
          <li v-for="item in pendingRemove.items.slice(0, 20)" :key="item.id">{{ getLabel(item) || ("#" + item.id) }}</li>
          <li v-if="pendingRemove.items.length > 20">and {{ pendingRemove.items.length - 20 }} more</li>
        </ul>
      </template>
      <template v-slot:footer>
        <div class="flex items-center justify-between w-full">
          <div class="flex items-center">
            <input id="skipSiteSettingsDeleteConfirm" v-model="skipRemoveConfirm" type="checkbox"
              class="w-4 h-4 text-blue-600 bg-gray-100 rounded border-gray-300 focus:ring-blue-500" />
            <label class="ml-2 text-sm font-medium text-gray-900" for="skipSiteSettingsDeleteConfirm">Don't ask again</label>
          </div>
          <div class="flex space-x-2">
            <button type="button" @click="confirmRemove(0)"
              class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">No</button>
            <button type="button" @click="confirmRemove(1)"
              class="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700">Yes, remove</button>
          </div>
        </div>
      </template>
    </modal-box>
  </div>
</template>

<script setup>
import { ref, reactive, getCurrentInstance } from "vue";
import AdminConfig from "../../../helpers/admin-config";
import { Toast, Loader, SafeErrorData, SafeJsonParse } from "../../../helpers/common";
import SiteWiseData from "./sitewise-data.vue";
import ModalBox from "./library/modal-box.vue";
import { SiteSettingsDeleteConfirm } from "../../../helpers/delete-confirm";

const props = defineProps([
  "dataAllSites",
  "dataMessage",
  "dataAllData",
  "dataSiteData",
  "dataCurrentKey",
  "dataSiteId",
  "dataAlertCss",
  "dataControllerName",
]);

const instance = getCurrentInstance();
const siteWiseComponent = ref(null);

// State
const siteId = ref(parseInt(props.dataSiteId));
const allSites = ref(SafeJsonParse(props.dataAllSites, []).filter((s) => s.id !== siteId.value));
const siteData = ref(SafeJsonParse(props.dataSiteData, []));
const allData = ref(SafeJsonParse(props.dataAllData, []));
const currentKey = ref(props.dataCurrentKey);
const searchKey = ref("");
const currentSite = ref("");
const controllerName = ref(typeof props.dataControllerName === "undefined" ? "site" : props.dataControllerName);

// Methods
const showHdeLoader = (show) => {
  if (show) {
    Loader.show(instance.proxy, "Please wait...");
  } else {
    Loader.hide(instance.proxy);
  }
};

const getLabel = (data) => {
  let label = "";
  if (data.name || data.alias) {
    label = data.name || data.alias;
  } else if (data.lang) {
    label = typeof data.lang.name === "undefined" ? "" : data.lang.name;
  }
  return label;
};

const populateData = (data) => {    
  allData.value = data;
  if (siteWiseComponent.value) {
    siteWiseComponent.value.setData("data", data);
  }
};

const getBySite = () => {
  if (currentSite.value !== "") {
    const url = AdminConfig.admin_path(
      `${controllerName.value}/getBySite/${currentSite.value}/${currentKey.value}`
    );
    showHdeLoader(true);
    axios
      .get(url)
      .then((response) => {
        populateData(response.data);
      })
      .catch((error) => {
        console.error("getBySite error:", SafeErrorData(error));
      })
      .finally(() => {
        showHdeLoader(false);
      });
  } else {
    populateData([]);
  }
};

const actionAdd = (allDataArr, seletedData, ids) => {
  console.log("copying now...");
  const postData = {
    fromSite: {
      site_id: currentSite.value,
      data: seletedData,
    },
    toSite: { site_id: siteId.value },
    type: currentKey.value,
  };
  showHdeLoader(true);
  const url = AdminConfig.admin_path(`${controllerName.value}/copySettings`);
  axios
    .post(url, postData)
    .then((response) => {
      const data = response.data;
      if (data.inserted === false) {
        Toast.show(instance.proxy, data.message || "Nothing happened.", 5000);
      } else {
        const ignored = data.ignored;
        const copied = data.copied;
        if (siteWiseComponent.value) {
          siteWiseComponent.value.setSiteData(data.siteData);
        }
        const msg = `${copied.length} Copied and ${ignored.length} ignored.`;
        Toast.show(instance.proxy, msg, 7000);
        console.info("Copied: ", copied);
        console.info("Ignored: ", ignored);        
      }
    })
    .catch((error) => {
      console.error("actionAdd error:", SafeErrorData(error));
    })
    .finally(() => {
      showHdeLoader(false);
    });
};

const removeBox = ref(null);
const skipRemoveConfirm = ref(false);
const pendingRemove = reactive({ items: [], ids: [] });

const actionRemove = (allDataArr, selectedData, ids) => {
  if (!ids || ids.length === 0) return false;
  pendingRemove.items = selectedData;
  pendingRemove.ids = ids;
  if (SiteSettingsDeleteConfirm.isSkipped()) {
    removeNow();
  } else if (removeBox.value) {
    skipRemoveConfirm.value = false;
    removeBox.value.open();
  }
};

const confirmRemove = (isOk = 0) => {
  if (removeBox.value) removeBox.value.close();
  if (isOk !== 1) return;
  SiteSettingsDeleteConfirm.remember(skipRemoveConfirm.value);
  removeNow();
};

const removeNow = () => {
  // Always the site being edited: the server only removes that site's own rows.
  const postData = {
    site_id: siteId.value,
    ids: pendingRemove.ids,
    type: currentKey.value,
  };

  const url = AdminConfig.admin_path(`${controllerName.value}/removeSettings`);
  showHdeLoader(true);
  axios
    .post(url, postData)
    .then((response) => {
      const data = response.data || {};
      const deleted = Array.isArray(data.deleted) ? data.deleted.length : Number(data.deleted || 0);
      const skipped = Array.isArray(data.skipped) ? data.skipped : [];
      const parts = [];
      if (deleted > 0) parts.push(`${deleted} removed.`);
      skipped.forEach((s) => {
        const item = pendingRemove.items.find((i) => i.id === s.id);
        parts.push(`Kept ${item ? getLabel(item) || "#" + s.id : "#" + s.id}: ${s.reason}`);
      });
      if (parts.length === 0) parts.push("Nothing was removed.");
      Toast.show(instance.proxy, parts.join(" "), skipped.length > 0 ? 8000 : 5000);
      if (siteWiseComponent.value && data.siteData) {
        siteWiseComponent.value.setSiteData(data.siteData);
      }
    })
    .catch((error) => {
      const err = SafeErrorData(error);
      console.error("actionRemove error:", err);
      Toast.show(instance.proxy, err?.data?.message || err?.message || "Could not remove the selected records.", 6000);
    })
    .finally(() => {
      showHdeLoader(false);
    });
};

const doAction = (action, allDataArr, seletedData, ids) => {
  if (action === "add") {
    actionAdd(allDataArr, seletedData, ids);
  } else {
    actionRemove(allDataArr, seletedData, ids);
  }
};
</script>
