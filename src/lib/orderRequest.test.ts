import { describe, expect, it } from "vitest";
import { MAX_FILE_SIZE, MAX_REFERENCES, MAX_SOURCES, parseOrderRequest } from "./orderRequest";

const valid = {
  name: " Аня ",
  email: "anya@example.com",
  telegram: "https://t.me/anya_cases",
  phoneModel: "iPhone 16",
  idea: "Котик на луне",
  policy: "on",
  consent: "on",
};

type Fields = Record<string, string | File | (string | File)[]>;

const parse = (fields: Fields = {}) => {
  const data = new FormData();
  for (const [name, value] of Object.entries({ ...valid, ...fields }))
    for (const item of [value].flat()) data.append(name, item);
  return parseOrderRequest(data);
};

const image = (name = "cat.png", type = "image/png", size = 3) =>
  new File([new Uint8Array(size)], name, { type });

const customOf = (fields: Fields) => {
  const result = parse(fields);
  if (!result.ok || result.value.subject.kind !== "custom")
    throw new Error("Ожидалась принятая заявка на свой дизайн");
  return result.value.subject;
};

const names = (files: File[]) => files.map((file) => file.name);

describe("поля", () => {
  it("свой дизайн: пробелы убраны, ник без ссылки, файлов нет", () => {
    expect(parse()).toEqual({
      ok: true,
      value: {
        name: "Аня",
        email: "anya@example.com",
        telegram: "anya_cases",
        idea: "Котик на луне",
        level: undefined,
        subject: {
          kind: "custom",
          phoneModel: "iPhone 16",
          design: undefined,
          preview: undefined,
          sources: [],
          references: [],
        },
      },
    });
  });

  it("ошибка называет первое неверное поле", () => {
    expect(parse({ email: "anya", idea: "" })).toEqual({
      ok: false,
      error: { field: "email", reason: "field_email", message: "Похоже, в почте опечатка" },
    });
  });

  it("длинный текст обрезается", () => {
    expect(parse({ name: "я".repeat(101), idea: "я".repeat(3001) })).toMatchObject({
      value: { name: "я".repeat(100), idea: "я".repeat(3000) },
    });
  });

  it.each(["easy", "medium", "hard"])("уровень %s принимается", (level) => {
    expect(parse({ level })).toMatchObject({ value: { level } });
  });

  it.each(["", "epic", "toString"])("неизвестный уровень «%s» отбрасывается", (level) => {
    expect(parse({ level })).toMatchObject({ ok: true, value: { level: undefined } });
  });
});

describe("готовый чехол", () => {
  it("макет и файлы к покупке не прикладываются", () => {
    const result = parse({
      product: "42",
      phoneModel: "",
      design: "не JSON",
      references: image("cat.gif", "image/gif"),
    });
    expect(result).toMatchObject({
      ok: true,
      value: { subject: { kind: "ready", productId: 42 } },
    });
  });

  it("наибольший номер, который помещается в базу, принимается", () => {
    expect(parse({ product: "2147483647" })).toMatchObject({
      value: { subject: { productId: 2_147_483_647 } },
    });
  });

  it.each(["abc", "-1", "1.5", "7 OR 1=1", "2147483648"])("неверный номер «%s»", (product) => {
    expect(parse({ product })).toMatchObject({ ok: false, error: { reason: "product_taken" } });
  });
});

describe("макет", () => {
  it("объект JSON принимается", () => {
    expect(customOf({ design: '{"layers":[]}' }).design).toEqual({ layers: [] });
  });

  it.each(["{", "[]", "null", "1", `{"a":"${"я".repeat(100_000)}"}`])(
    "не объект или слишком длинный отклоняет заявку: %.10s",
    (design) => {
      expect(parse({ design })).toMatchObject({ ok: false, error: { reason: "design" } });
    },
  );

  it("неподходящие превью и картинки пропускаются, лишние картинки отбрасываются", () => {
    expect(customOf({ preview: image("note.txt", "text/plain") }).preview).toBeUndefined();
    expect(customOf({ preview: image("preview.png") }).preview?.name).toBe("preview.png");
    const { sources } = customOf({
      sources: [
        "текст",
        image("empty.png", "image/png", 0),
        image("huge.png", "image/png", MAX_FILE_SIZE + 1),
        image("max.png", "image/png", MAX_FILE_SIZE),
      ],
    });
    expect(names(sources)).toEqual(["max.png"]);
    const many = Array.from({ length: MAX_SOURCES + 1 }, () => image());
    expect(customOf({ sources: many }).sources).toHaveLength(MAX_SOURCES);
  });
});

describe("референсы", () => {
  it("JPG, PNG и WEBP принимаются", () => {
    const references = [
      image("a.jpg", "image/jpeg"),
      image("b.png"),
      image("c.webp", "image/webp", MAX_FILE_SIZE),
    ];
    expect(names(customOf({ references }).references)).toEqual(["a.jpg", "b.png", "c.webp"]);
  });

  it("пустое поле выбора файлов — это не референс", () => {
    const empty = new File([], "", { type: "application/octet-stream" });
    expect(customOf({ references: empty }).references).toEqual([]);
  });

  it.each([
    ["лишний", Array.from({ length: MAX_REFERENCES + 1 }, () => image()), "не больше 3"],
    ["не того типа", [image(), image("a.gif", "image/gif")], "только JPG, PNG или WEBP"],
    ["пустой", [image("a.png", "image/png", 0)], "только JPG, PNG или WEBP"],
    ["текст вместо файла", ["a.png"], "только JPG, PNG или WEBP"],
    ["слишком большой", [image("a.png", "image/png", MAX_FILE_SIZE + 1)], "слишком большое"],
  ])("%s отклоняет заявку целиком", (_name, references, message) => {
    expect(parse({ references })).toEqual({
      ok: false,
      error: { reason: "references", message: expect.stringContaining(message) },
    });
  });
});
