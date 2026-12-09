<template>
  <div v-if="info" class="mb-3">
    <p><strong>How should the {{ what }} run?</strong></p>
    <div v-for="opt in modes" :key="opt.value" class="form-check">
      <label class="form-check-label">
        <input type="radio" class="form-check-input" :value="opt.value" :checked="modelValue === opt.value" @change="$emit('update:modelValue', opt.value)" />
        {{ opt.label }} <small class="text-muted">{{ opt.help(what) }}</small>
      </label>
    </div>
    <p :class="['small mt-2 mb-0', toneCss]">{{ status.text }}</p>
    <p class="small">Next {{ what }}: <b>{{ next === "queue" ? "in the background" : "right now" }}</b></p>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { RUN_MODES, resolveRunMode, queueStatus } from "../../../helpers/run-mode";

const props = defineProps({ info: { type: Object, default: null }, what: { type: String, default: "copy" }, modelValue: { type: String, default: "auto" } });
defineEmits(["update:modelValue"]);

const modes = RUN_MODES;
const status = computed(() => queueStatus(props.info, props.what));
const next = computed(() => resolveRunMode(props.info, props.modelValue));
const toneCss = computed(() => ({ ok: "text-success", warn: "text-warning", info: "text-muted" })[status.value.tone]);
</script>
