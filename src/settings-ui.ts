import { App, PluginSettingTab, Setting } from "obsidian";
import type { SettingDefinition, SettingDefinitionItem } from "obsidian";
import type DateSuggestPlugin from "./main";
import type { DateSuggestSettings } from "./settings";

type SettingKey = keyof DateSuggestSettings;

interface SettingSection {
	heading?: string;
	items: SettingDefinition<SettingKey>[];
}

const FIRST_DAY_OPTIONS: Record<DateSuggestSettings["firstDayOfWeek"], string> = {
	locale: "Locale default",
	sunday: "Sunday",
	monday: "Monday",
};

const SECTIONS: SettingSection[] = [
	{
		items: [
			{
				name: "Date format",
				desc: "Moment.js format string for inserted dates",
				control: { type: "text", key: "dateFormat" },
			},
			{
				name: "Trigger phrase",
				desc: "Character(s) that open the date suggest menu",
				control: { type: "text", key: "triggerPhrase" },
			},
			{
				name: "Insert as link",
				desc: "Wrap inserted dates in [[wikilinks]]",
				control: { type: "toggle", key: "insertAsLink" },
			},
		],
	},
	{
		heading: "Calendar",
		items: [
			{
				name: "First day of week",
				desc: "Choose the first day displayed in the calendar popup",
				control: { type: "dropdown", key: "firstDayOfWeek", options: FIRST_DAY_OPTIONS },
			},
		],
	},
	{
		heading: "Time",
		items: [
			{
				name: "Enable time",
				desc: "Append the current time when inserting a date",
				control: { type: "toggle", key: "enableTime" },
			},
			{
				name: "Time format",
				desc: "Moment.js format string for the appended time",
				control: { type: "text", key: "timeFormat" },
			},
		],
	},
	{
		heading: "Advanced",
		items: [
			{
				name: "Keep alias",
				desc: "When inserting as a link, preserve the original trigger text as an alias (e.g. [[date|alias]])",
				control: { type: "toggle", key: "keepAlias" },
			},
			{
				name: "Enable natural language",
				desc: "Allow typing phrases like 'next monday' or 'in 3 days' to find dates",
				control: { type: "toggle", key: "enableNaturalLanguage" },
			},
		],
	},
];

export class DateSuggestSettingTab extends PluginSettingTab {
	plugin: DateSuggestPlugin;

	constructor(app: App, plugin: DateSuggestPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/** Obsidian 1.13.0 and later: declarative settings, indexed by settings search. */
	getSettingDefinitions(): SettingDefinitionItem[] {
		return SECTIONS.map((section): SettingDefinitionItem =>
			section.heading
				? { type: "group", heading: section.heading, items: section.items }
				: { type: "group", items: section.items }
		);
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as SettingKey];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		Object.assign(this.plugin.settings, { [key]: value });
		await this.plugin.saveSettings();
	}

	/** Fallback for Obsidian versions older than 1.13.0, built from the same definitions. */
	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		for (const section of SECTIONS) {
			if (section.heading) {
				new Setting(containerEl).setName(section.heading).setHeading();
			}
			for (const item of section.items) {
				this.renderLegacySetting(containerEl, item);
			}
		}
	}

	private renderLegacySetting(containerEl: HTMLElement, item: SettingDefinition<SettingKey>): void {
		const setting = new Setting(containerEl).setName(item.name);
		if (item.desc) setting.setDesc(item.desc);

		const control = item.control;
		if (!control) return;
		const key = control.key;
		const save = (value: unknown) => this.setControlValue(key, value);

		if (control.type === "toggle") {
			setting.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings[key] === true).onChange(save)
			);
		} else if (control.type === "dropdown") {
			setting.addDropdown((dropdown) =>
				dropdown
					.addOptions(control.options)
					.setValue(String(this.plugin.settings[key]))
					.onChange(save)
			);
		} else if (control.type === "text") {
			setting.addText((text) =>
				text.setValue(String(this.plugin.settings[key])).onChange(save)
			);
		}
	}
}
