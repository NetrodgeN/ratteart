/** Текст для <script type="application/ld+json">. «<» заменяется на \u003c: иначе строка с «</script>»
    закрыла бы тег */
export default function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
