<script setup lang="ts">
import BaseModal from "@/components/ui/BaseModal.vue";

const open = defineModel<boolean>({ default: false });

// Demo measurements. Replace with your real size chart.
const rows = [
  { size: "XS", chest: "86–91", waist: "71–76" },
  { size: "S", chest: "92–97", waist: "77–82" },
  { size: "M", chest: "98–103", waist: "83–88" },
  { size: "L", chest: "104–109", waist: "89–94" },
  { size: "XL", chest: "110–117", waist: "95–102" },
];
</script>

<template>
  <BaseModal v-model="open" title="Size guide">
    <p class="intro">
      Body measurements in centimetres. If you are between sizes, we suggest
      sizing up.
    </p>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Size</th>
            <th>Chest (cm)</th>
            <th>Waist (cm)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.size">
            <th scope="row">{{ r.size }}</th>
            <td>{{ r.chest }}</td>
            <td>{{ r.waist }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </BaseModal>
</template>

<style scoped>
.intro {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  margin-bottom: var(--space-4);
}
.table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}
th,
td {
  padding: 0.6rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}
thead th {
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}
tbody th {
  font-weight: 600;
}
</style>
