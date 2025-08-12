import { LitElement, html } from 'lit-element';


class RoomCardEditor extends LitElement {
	setConfig(config) {
		this._config = config;
		this._currentTab = 0;
	}

	static get properties() {
		return {
			hass: { attribute: false },
			_config: { state: true },
		};
	}

	_deleteStateEntity(idx) {
		if (!this._config) return;

		this._config.entities.splice(idx, 1);
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config } }));
	}

	_moveStateEntity(idx, pos) {
		if (!this._config) return;

		[this._config.entities[idx], this._config.entities[idx + pos]] = [
			this._config.entities[idx + pos],
			this._config.entities[idx],
		];
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config } }));
	}

	_addEntityState() {
		if (!this._config) return;

		this._config.entities.push({ type: 'template' });
		this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config } }));
	}

	_valueChanged(ev) {
		if (!this._config || !this.hass) {
			return;
		}

		const event = new CustomEvent('config-changed', {
			detail: { config: ev.detail.value },
			bubbles: true,
			composed: true,
		});
		this.dispatchEvent(event);
	}

	_valueChangedEntity(entity, ev) {
		if (!this._config || !this.hass) {
			return;
		}

		const entities = [...this._config.entities];
		entities[entity] = ev.detail.value;
		this._config.entities = entities;

		const event = new CustomEvent('config-changed', {
			detail: { config: this._config },
			bubbles: true,
			composed: true,
		});
		this.dispatchEvent(event);
	}

	_getEntitySchema(item) {
		let baseSchema = [
			{
				name: 'entity',
				label: 'Entity (optional - determines icon and color automatically)',
				selector: { entity: {} },
			},
			{
				name: 'on_state',
				label: 'On State (when entity matches this value, state is considered "on")',
				selector: { text: {} },
			},
			{
				type: 'grid',
				name: '',
				schema: [
					{
						name: 'icon_template',
						label: 'Icon Template (overrides entity icon)',
						selector: { template: {} },
					},
					{
						name: 'color_template', 
						label: 'Color Template (overrides entity color)',
						selector: { template: {} },
					},
				],
			},
			{
				name: 'background_color_template',
				label: 'Background Color Template',
				selector: { template: {} },
			},
			{
				type: 'grid',
				name: '',
				schema: [
					{
						name: 'tap_action',
						label: 'Tap Action',
						selector: { 'ui-action': {} },
					},
					{
						name: 'hold_action',
						label: 'Hold Action',
						selector: { 'ui-action': {} },
					},
				],
			},
		];

		const shouldExpand = !item.entity && !item.icon_template;
		return [
			{
				type: 'expandable',
				expanded: shouldExpand,
				name: '',
				title: 'State Configuration',
				schema: baseSchema,
			},
		];
	}

	_renderEntities() {
		if (!this._config) {
			return html``;
		}
		
		if (this._config.entities === undefined) {
			this._config.entities = [];
		}

		return html`
			${this._config.entities?.map(
				(entity, entity_idx) => html`
					<div class="box">
						<div class="toolbar">
							<mwc-icon-button
								.disabled=${entity_idx === 0}
								@click=${() => this._moveStateEntity(entity_idx, -1)}
							>
								<ha-icon .icon=${'mdi:arrow-up'}></ha-icon>
							</mwc-icon-button>
							<mwc-icon-button
								.disabled=${entity_idx === this._config.entities.length - 1}
								@click=${() => this._moveStateEntity(entity_idx, 1)}
							>
								<ha-icon .icon=${'mdi:arrow-down'}></ha-icon>
							</mwc-icon-button>
							<mwc-icon-button @click=${() => this._deleteStateEntity(entity_idx)}>
								<ha-icon .icon=${'mdi:close'}></ha-icon>
							</mwc-icon-button>

							<ha-form
								.hass=${this.hass}
								.schema=${this._getEntitySchema(entity)}
								.data=${entity}
								.computeLabel=${(s) => s.label ?? s.name}
								@value-changed=${(ev) => this._valueChangedEntity(entity_idx, ev)}
							></ha-form>
						</div>
					</div>
				`
			)}
		`;
	}

	render() {
		return html`
			<ha-form
				.hass=${this.hass}
				.data=${this._config}
				.schema=${[
					// ===== CONFIGURAZIONE BASE =====
					{
						type: 'expandable',
						expanded: true,
						name: '',
						title: 'Basic Configuration',
						schema: [
							{
								name: 'name',
								label: 'Name',
								required: true,
								selector: { text: {} },
							},
							{
								name: 'icon',
								label: 'Icon',
								required: true,
								selector: { icon: {} },
							},
						],
					},

					// ===== STILE NOME =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Name Styling',
						schema: [
							{
								name: 'name_font_size',
								label: 'Name Font Size (CSS value, e.g., 18px, 1.2rem)',
								selector: { text: {} },
							},
							{
								name: 'name_color',
								label: 'Name Color (CSS color or template)',
								selector: { template: {} },
							},
						],
					},

					// ===== CONFIGURAZIONE ICONA PRINCIPALE =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Main Icon Configuration',
						schema: [
							{
								name: 'icon_color',
								label: 'Icon Color (CSS color or template)',
								selector: { template: {} },
							},
							{
								name: 'main_icon_size',
								label: 'Main Icon Size (CSS value, e.g., 130px, 150px)',
								selector: { text: {} },
							},
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'icon_margin_left',
										label: 'Icon Position Left (CSS value, e.g., -10px, 5px)',
										selector: { text: {} },
									},
									{
										name: 'icon_margin_bottom',
										label: 'Icon Position Bottom (CSS value, e.g., -60px, -40px)',
										selector: { text: {} },
									},
								],
							},
						],
					},

					// ===== CERCHIO DI SFONDO =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Background Circle',
						schema: [
							{
								name: 'show_background_circle',
								label: 'Show Background Circle behind card icon',
								selector: { boolean: {} },
							},
							{
								name: 'background_circle_color',
								label: 'Background Circle Color (CSS color or template)',
								selector: { template: {} },
							},
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'background_circle_opacity',
										label: 'Background Circle Opacity',
										selector: { number: { min: 0, max: 1, step: 0.01 } },
									},
									{
										name: 'background_circle_size',
										label: 'Background Circle Size (CSS value, e.g., 170px, 200px)',
										selector: { text: {} },
									},
								],
							},
						],
					},

					// ===== INFORMAZIONI SECONDARIE =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Secondary Information',
						schema: [
							{
								name: 'secondary',
								label: 'Secondary Info Content',
								helper: 'Supports: text, templates, icons (mdi/phu/hass/custom:icon-name or icon:color), entities (entity:sensor.temperature), line breaks (\\n). Use \\s for spacing (\\s = 1 space, \\s2 = 2 spaces, \\s3 = 3 spaces, etc). Example: "mdi:temperature-celsius:red\\s3entity:sensor.temp\\s2mdi:water-percent:blue"',
								selector: { template: {} },
							},
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'secondary_color',
										label: 'Secondary Info Text Color',
										selector: { template: {} },
									},
									{
										name: 'secondary_font_size',
										label: 'Secondary Info Font Size (CSS value, e.g., 14px, 1rem)',
										selector: { text: {} },
									},
								],
							},
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'secondary_icon_color',
										label: 'Secondary Info Icons Default Color (can be overridden inline)',
										selector: { template: {} },
									},
									{
										name: 'secondary_icon_size',
										label: 'Secondary Info Icons Size (CSS value, e.g., 16px, 1.2rem)',
										selector: { text: {} },
									},
								],
							},
							{
								name: 'secondary_icon_spacing',
								label: 'Icon-Text Spacing (CSS value, e.g., 0px, 1px, 2px)',
								selector: { text: {} },
							},
						],
					},

					// ===== AZIONI =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Actions',
						schema: [
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'tap_action',
										label: 'Tap Action',
										selector: { 'ui-action': {} },
									},
									{
										name: 'hold_action',
										label: 'Hold Action',
										selector: { 'ui-action': {} },
									},
								],
							},
						],
					},

					// ===== OPZIONI AVANZATE =====
					{
						type: 'expandable',
						expanded: false,
						name: '',
						title: 'Advanced Options',
						schema: [
							{
								name: 'card_height',
								label: 'Card Height (CSS value, e.g., 204px, 180px, auto)',
								selector: { text: {} },
							},
							{
								name: 'states_vertical_gap',
								label: 'States Vertical Gap (CSS value, e.g., 12px, 8px)',
								selector: { text: {} },
							},
							{
								type: 'grid',
								name: '',
								schema: [
									{
										name: 'state_icon_size',
										label: 'State Icons Size (CSS value, e.g., 1.8rem, 24px)',
										selector: { text: {} },
									},
									{
										name: 'state_item_size',
										label: 'State Circle Size (CSS value, e.g., 45px, 50px)',
										selector: { text: {} },
									},
								],
							},
							{
								name: 'entities_reverse_order',
								label: 'Show entities from bottom to top',
								selector: { boolean: {} },
							},
						],
					},
				]}
				.computeLabel=${(s) => s.label ?? s.name}
				@value-changed=${this._valueChanged}
			></ha-form>

			<div style="display: flex;justify-content: space-between; margin-top: 20px;">
				<p>States Configuration</p>
				<mwc-button style="margin-top: 5px;" @click=${this._addEntityState}>
					<ha-icon .icon=${'mdi:plus'}></ha-icon>Add State
				</mwc-button>
			</div>

			${this._renderEntities()}
		`;
	}
}

customElements.define('myroom-card-minimalist-editor', RoomCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
	type: 'myroom-card-minimalist',
	name: 'My Room Card Minimalist',
	preview: true,
	description: 'Display the state of a room at a glance - in UI Lovelace Minimalist style',
	documentationURL: 'https://github.com/unbekannt3/room-card-minimalist',
});