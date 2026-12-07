<template>
  <div class="col mt-2">
    <div class="mb-2">
      Copy From:
      <select
        class="form-select inline width-auto"
        @change="getBySite()"
        v-model="currentSite"
      >
        <option value="">Select Site</option>
        <option v-for="site in allSites" :value="site.id">
          {{ getLabel(site) }}
        </option>
      </select>
    </div>
  </div>
  <div class="row">
    <SiteWiseData
      ref="siteWiseComponent"
      :data-message="dataMessage"
      :data-site-data="JSON.stringify(siteData)"
      :data-all-data="JSON.stringify(allData)"
      :data-current-key="currentKey"
      :data-site-id="siteId"
      :data-default-action-for-save="doAction"
      :data-alert-css="dataAlertCss"
    >
    </SiteWiseData>
  </div>
  <!-- Remove selected: its own confirm, separate from the list-row delete popup -->
  <modal-box ref="removeBox" :data-show-footer="true" :data-show-modal="false" @on-close="confirmRemove">
    <template v-slot:title>Remove from this site?</template>
    <template v-slot:content>
      <p class="text-danger">
        This permanently deletes {{ pendingRemove.items.length }} {{ pendingRemove.items.length === 1 ? "record" : "records" }} from this site. It can't be undone.
      </p>
      <ul class="small" style="max-height: 12rem; overflow: auto">
        <li v-for="item in pendingRemove.items.slice(0, 20)" :key="item.id">{{ getLabel(item) || ("#" + item.id) }}</li>
        <li v-if="pendingRemove.items.length > 20">and {{ pendingRemove.items.length - 20 }} more</li>
      </ul>
    </template>
    <template v-slot:footer>
      <div class="row">
        <div class="col-auto">
          <div class="form-check pt-2">
            <input id="skipSiteSettingsDeleteConfirm" v-model="skipRemoveConfirm" class="form-check-input" type="checkbox" />
            <label class="form-check-label" for="skipSiteSettingsDeleteConfirm">Don't ask again</label>
          </div>
        </div>
        <div class="col-auto">
          <button type="button" class="btn btn-default" @click="confirmRemove(0)">No</button>
          <button type="button" class="btn btn-danger ms-2" @click="confirmRemove(1)">Yes, remove</button>
        </div>
      </div>
    </template>
  </modal-box>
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
    const what = currentKey.value;
    const url = AdminConfig.admin_path(`${controllerName.value}/getBySite/${currentSite.value}/${what}`);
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

const actionAdd = (allDataArr, selectedData, ids) => {
  console.log("copying now...");
  const postData = {
    fromSite: {
      site_id: currentSite.value,
      data: selectedData,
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
        const msg = `${copied.length} Copied and ${ignored.length} ignored. Open console for details`;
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

const doAction = (action, allDataArr, selectedData, ids) => {
  if (action === "add") {
    actionAdd(allDataArr, selectedData, ids);
  } else {
    actionRemove(allDataArr, selectedData, ids);
  }
};
</script>

