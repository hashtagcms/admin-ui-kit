<template>
  <div v-if="info" class="space-y-2">
    <label class="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">How should the {{ what }} run?</label>
    <div class="bg-gray-50/50 border border-gray-100 rounded-lg px-5 py-4 space-y-1">
      <label v-for="opt in modes" :key="opt.value" class="flex items-start gap-3 py-1 cursor-pointer text-sm">
        <input type="radio" class="mt-1" :value="opt.value" :checked="modelValue === opt.value" @change="$emit('update:modelValue', opt.value)" />
        <span>
          <span class="font-bold text-gray-700">{{ opt.label }}</span><br />
          <span class="text-gray-500 text-xs">{{ opt.help(what) }}</span>
        </span>
      </label>
      <p :class="['pt-2 text-xs', toneCss]">{{ status.text }}</p>
      <p class="text-xs text-gray-700">Next {{ what }}: <b>{{ next === "queue" ? "in the background" : "right now" }}</b></p>
    </div>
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
const toneCss = computed(() => ({ ok: "text-green-700", warn: "text-amber-700", info: "text-gray-600" })[status.value.tone]);
</script>
