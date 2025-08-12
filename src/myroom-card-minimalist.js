import { LitElement, html, css } from 'lit-element';
import packageInfo from '../package.json';


class RoomCard extends LitElement {
	// The height of your card. Home Assistant uses this to automatically
	// distribute all cards over the available columns.
	getCardSize() {
		return 2;
	}

	// This will make parts of the card rerender when this.hass or this._config is changed.
	// this.hass is updated by Home Assistant whenever anything happens in your system
	static get properties() {
		return {
			hass: { attribute: false },
			_config: { state: true },
			_templateResults: { state: true },
			_unsubRenderTemplates: { state: true },
		};
	}

	// Our initial states
	constructor() {
		super();
		this._templateResults = {};
		this._unsubRenderTemplates = new Map();
		this._holdTimeout = null;
		this._holdFired = false;
	}

	// Called by HASS when config is changed
	setConfig(config) {
		this._tryDisconnect();

		if (!config.name) {
			throw new Error('You need to define a name for the room');
		}

		if (!config.icon) {
			throw new Error('You need to define an Icon for the room');
		}

		this._config = {
			secondary: '',
			secondary_color: 'var(--secondary-text-color)',
			name_font_size: '18px',
			name_color: 'var(--primary-text-color)',
			secondary_font_size: '14px',
			secondary_icon_color: 'var(--secondary-text-color)',
			secondary_icon_size: '16px',
			secondary_icon_spacing: '0px',
			icon_color: 'var(--primary-text-color)',
			entities: [],
			show_background_circle: true,
			background_circle_color: 'var(--accent-color)',
			background_circle_opacity: 0.2,
			background_circle_size: '170px',
			main_icon_size: '130px',
			icon_margin_left: '-10px',
			icon_margin_bottom: '-60px',
			card_height: '204px',
			states_vertical_gap: '12px',
			state_icon_size: '1.8rem',
			state_item_size: '45px',
			entities_reverse_order: false,
			...config,
		};
	}

	// Called by HASS
	updated(changedProps) {
		super.updated(changedProps);
		if (!this._config || !this.hass) {
			return;
		}

		this._tryConnect(this._config.secondary);
		this._connectSecondaryEntities(this._config.secondary);
	}

	// Called by HASS
	connectedCallback() {
		super.connectedCallback();
		this._tryConnect(this._config.secondary);
		this._connectSecondaryEntities(this._config.secondary);
	}

	// Called by HASS
	disconnectedCallback() {
		this._tryDisconnect();
	}

	// Register our custom editor
	static getConfigElement() {
		return document.createElement('myroom-card-minimalist-editor');
	}

	// Provide stub config for preview
	static getStubConfig() {
		return {
			name: 'Living Room',
			icon: 'mdi:sofa',
			icon_color: '#3d5afe',
			background_circle_color: 'rgba(61, 90, 254, 0.2)',
			secondary:
				'mdi:temperature-celsius:red\\s2entity:sensor.living_room_temperature\\n65%\\s2mdi:water-percent:blue\\s3phu:custom-icon:green',
			name_font_size: '20px',
			name_color: '#3d5afe',
			secondary_font_size: '16px',
			secondary_icon_color: '#ff6b6b',
			secondary_icon_size: '24px',
			main_icon_size: '130px',
			background_circle_size: '170px',
			entities: [
				{
					entity: 'light.living_room_lights',
					icon_template: '{% if is_state("light.living_room_lights", "on") %}mdi:ceiling-light{% else %}mdi:ceiling-light-outline{% endif %}',
					color_template: '{% if is_state("light.living_room_lights", "on") %}orange{% else %}grey{% endif %}',
				},
				{
					entity: 'binary_sensor.living_room_motion',
					color_template: '{% if is_state("binary_sensor.living_room_motion", "on") %}green{% else %}grey{% endif %}',
				},
				{
					entity: 'sensor.luci_accese',
					on_state: '0',
					icon_template: 'mdi:lightbulb-group',
					color_template: '{% if is_state("sensor.luci_accese", "0") %}grey{% else %}orange{% endif %}',
				},
			],
		};
	}


	// The render() function of a LitElement returns the HTML of your card, and any time one or the
	// properties defined above are updated, the correct parts of the rendered html are magically
	// replaced with the new values.  Check https://lit.dev for more info.
	render() {
		const secondary = this._config.secondary;
		const processedSecondary = this._processSecondaryInfo(secondary);
		const secondaryColor = this._getValueRawOrTemplate(this._config.secondary_color);
		let entitiesToShow = this._config.entities.slice(0, 4); // Always show max 4 entities

		// Reverse order if configured
		if (this._config.entities_reverse_order) {
			entitiesToShow = [...entitiesToShow].reverse();
		}

		// Get colors from configuration
		const titleColor = this._getValueRawOrTemplate(this._config.name_color || 'var(--primary-text-color)');
		const finalSecondaryColor = secondaryColor;
		const iconColor = this._getValueRawOrTemplate(this._config.icon_color || 'var(--primary-text-color)');
		const backgroundCircleColor = this._getValueRawOrTemplate(this._config.background_circle_color || 'var(--accent-color)');

		// Get custom font sizes
		const nameFontSize = this._getValueRawOrTemplate(this._config.name_font_size || '18px');
		const secondaryFontSize = this._getValueRawOrTemplate(
			this._config.secondary_font_size || '14px'
		);

		// Get icon and circle sizes
		const mainIconSize = this._getValueRawOrTemplate(this._config.main_icon_size || '130px');
		const backgroundCircleSize = this._getValueRawOrTemplate(
			this._config.background_circle_size || '170px'
		);

		// Get positioning and layout values
		const iconMarginLeft = this._getValueRawOrTemplate(this._config.icon_margin_left || '-10px');
		const iconMarginBottom = this._getValueRawOrTemplate(this._config.icon_margin_bottom || '-60px');
		const cardHeight = this._getValueRawOrTemplate(this._config.card_height || '204px');
		const statesVerticalGap = this._getValueRawOrTemplate(this._config.states_vertical_gap || '12px');
		const stateIconSize = this._getValueRawOrTemplate(this._config.state_icon_size || '1.8rem');
		const stateItemSize = this._getValueRawOrTemplate(this._config.state_item_size || '45px');

		return html`
			<ha-card
				@click=${(e) => this._handleCardClick(e)}
				@mousedown=${(e) => this._handleCardMouseDown(e)}
				@mouseup=${(e) => this._handleCardMouseUp(e)}
				@mouseleave=${(e) => this._handleCardMouseLeave(e)}
				@touchstart=${(e) => this._handleCardTouchStart(e)}
				@touchend=${(e) => this._handleCardTouchEnd(e)}
				@contextmenu=${(e) => this._handleCardContextMenu(e)}
				.config=${this._config}
				tabindex="0"
			>
				<div class="container" style="--main-icon-size: ${mainIconSize}; --background-circle-size: ${backgroundCircleSize}; --icon-margin-left: ${iconMarginLeft}; --icon-margin-bottom: ${iconMarginBottom}; --card-height: ${cardHeight}; --states-vertical-gap: ${statesVerticalGap}; --state-icon-size: ${stateIconSize}; --state-item-size: ${stateItemSize}">
					<div class="content-main">
						<div class="text-content">
							<span
								class="primary"
								style="color: ${titleColor}; font-size: ${nameFontSize}"
								>${this._config.name}</span
							>
							${processedSecondary
								? html`<div
										class="secondary"
										style="color: ${finalSecondaryColor}; font-size: ${secondaryFontSize}"
									>
										${processedSecondary.map(
											(line, lineIndex) => html`
												${lineIndex > 0 ? html`<br />` : ''}
												${line.map((part) => part)}
											`
										)}
									</div>`
								: ''}
						</div>

						<div class="icon-container">
							${this._config.show_background_circle !== false
								? html`
										<div
											class="icon-background"
											style="background-color: ${backgroundCircleColor}; opacity: ${this._config.background_circle_opacity}"
										></div>
									`
								: ''}
							<div
								class="icon"
								style="--icon-color: ${iconColor};"
							>
								<ha-icon .icon=${this._config.icon} />
							</div>
						</div>
					</div>

					<div class="content-right">
						<div
							class="states ${this._config.entities_reverse_order
								? 'reverse-order'
								: ''}"
						>
							${entitiesToShow.map((item) => {
								return this._getItemHTML(item);
							})}
						</div>
					</div>
				</div>
			</ha-card>
		`;
	}


	// Handle card click
	_handleCardClick(e) {
		if (this._holdFired) {
			this._holdFired = false;
			return;
		}
		e.stopPropagation();
		this._fireHassAction(this._config, 'tap');
	}

	// Handle card mouse down
	_handleCardMouseDown(e) {
		if (e.button !== 0) return; // Only left mouse button
		// Don't start hold timer if clicking on a state item
		if (e.target.closest('.state-item')) return;
		this._startHoldTimer(() => this._fireHassAction(this._config, 'hold'));
	}

	// Handle card mouse up
	_handleCardMouseUp() {
		this._clearHoldTimer();
	}

	// Handle card mouse leave
	_handleCardMouseLeave() {
		this._clearHoldTimer();
	}

	// Handle card touch start
	_handleCardTouchStart(e) {
		// Don't start hold timer if touching a state item
		if (e.target.closest('.state-item')) return;
		this._startHoldTimer(() => this._fireHassAction(this._config, 'hold'));
	}

	// Handle card touch end
	_handleCardTouchEnd() {
		this._clearHoldTimer();
	}

	// Handle card context menu (right-click)
	_handleCardContextMenu(e) {
		e.preventDefault();
		e.stopPropagation();
		this._fireHassAction(this._config, 'hold');
	}

	// Handle item click
	_handleItemClick(e, item) {
		if (this._holdFired) {
			this._holdFired = false;
			return;
		}
		e.stopPropagation();
		this._fireHassAction(item, 'tap');
	}

	// Handle item mouse down
	_handleItemMouseDown(e, item) {
		if (e.button !== 0) return; // Only left mouse button
		e.stopPropagation(); // Prevent card from handling this
		this._startHoldTimer(() => this._fireHassAction(item, 'hold'));
	}

	// Handle item mouse up
	_handleItemMouseUp() {
		this._clearHoldTimer();
	}

	// Handle item mouse leave
	_handleItemMouseLeave() {
		this._clearHoldTimer();
	}

	// Handle item touch start
	_handleItemTouchStart(e, item) {
		e.stopPropagation(); // Prevent card from handling this
		this._startHoldTimer(() => this._fireHassAction(item, 'hold'));
	}

	// Handle item touch end
	_handleItemTouchEnd() {
		this._clearHoldTimer();
	}

	// Handle item context menu (right-click)
	_handleItemContextMenu(e, item) {
		e.preventDefault();
		e.stopPropagation();
		this._fireHassAction(item, 'hold');
	}

	// Start hold timer
	_startHoldTimer(callback) {
		this._clearHoldTimer();
		this._holdFired = false;
		this._holdTimeout = setTimeout(() => {
			this._holdFired = true;
			callback();
		}, 500); // 500ms hold time
	}

	// Clear hold timer
	_clearHoldTimer() {
		if (this._holdTimeout) {
			clearTimeout(this._holdTimeout);
			this._holdTimeout = null;
		}
	}

	// Fire HA action event
	_fireHassAction(config, action) {
		const event = new Event('hass-action', {
			bubbles: true,
			composed: true,
		});

		// Create action config with entity if available
		const actionConfig = {
			entity: config.entity,
			tap_action: config.tap_action || this._getDefaultAction(config),
			hold_action: config.hold_action,
			double_tap_action: config.double_tap_action,
		};

		event.detail = {
			config: actionConfig,
			action: action,
		};

		this.dispatchEvent(event);
	}

	// Get default action for config
	_getDefaultAction(config) {
		// For main card, default to more-info or navigation
		if (!config.type) {
			return config.tap_action || { action: 'more-info' };
		}

		// For entity items, default to toggle for certain domains
		if (config.type === 'entity' && config.entity) {
			const domain = config.entity.split('.')[0];
			if (
				['light', 'switch', 'fan', 'automation', 'script', 'input_boolean'].includes(domain)
			) {
				return {
					action: 'call-service',
					service: domain + '.toggle',
					target: { entity_id: config.entity },
				};
			}
		}

		return { action: 'more-info' };
	}

	// Get the state icon for an item
	_getItemHTML(item) {
		// Determine state from entity if present
		let stateIsOn = false;
		if (item.entity) {
			const stateValue = this._getValue(item.entity);
			if (item.on_state) {
				stateIsOn = stateValue == item.on_state;
			} else {
				// Default logic for common domains if no on_state specified
				const domain = item.entity.split('.')[0];
				if (['light', 'switch', 'fan', 'automation', 'script', 'input_boolean'].includes(domain)) {
					stateIsOn = stateValue === 'on';
				} else if (domain === 'climate') {
					stateIsOn = stateValue !== 'off';
				} else {
					stateIsOn = stateValue !== 'unknown' && stateValue !== 'unavailable';
				}
			}
		}

		// Determine icon
		let icon = 'mdi:help-circle'; // Default icon
		if (item.icon_template) {
			// Use template for icon
			icon = this._getValueRawOrTemplate(item.icon_template);
		} else if (item.entity) {
			// Get icon from entity
			const entityState = this.hass.states[item.entity];
			if (entityState && entityState.attributes && entityState.attributes.icon) {
				icon = entityState.attributes.icon;
			} else {
				// Use domain default icons
				const domain = item.entity.split('.')[0];
				const domainIcons = {
					'light': stateIsOn ? 'mdi:lightbulb' : 'mdi:lightbulb-outline',
					'switch': stateIsOn ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline',
					'fan': stateIsOn ? 'mdi:fan' : 'mdi:fan-off',
					'climate': 'mdi:thermostat',
					'cover': 'mdi:window-shutter',
					'lock': stateIsOn ? 'mdi:lock-open' : 'mdi:lock',
					'binary_sensor': stateIsOn ? 'mdi:radiobox-marked' : 'mdi:radiobox-blank',
					'sensor': 'mdi:eye',
				};
				icon = domainIcons[domain] || 'mdi:help-circle';
			}
		}

		// Determine color
		let finalIconColor = 'var(--primary-text-color)';
		if (item.color_template) {
			// Use template for color
			finalIconColor = this._getValueRawOrTemplate(item.color_template);
		} else if (stateIsOn) {
			finalIconColor = 'var(--primary-color)';
		} else {
			finalIconColor = 'var(--secondary-text-color)';
		}

		// Determine background color - use icon color with 0.4 transparency
		let finalBackgroundColor = 'var(--secondary-background-color)';
		if (item.background_color_template) {
			finalBackgroundColor = this._getValueRawOrTemplate(item.background_color_template);
		} else {
			// Convert icon color to rgba with 0.4 transparency
			const iconColorForBackground = this._convertColorToRgba(finalIconColor, 0.4);
			finalBackgroundColor = iconColorForBackground;
		}


		const iconClass = stateIsOn ? 'on' : 'off';

		return html`
			<ha-card
				@click=${(e) => this._handleItemClick(e, item)}
				@mousedown=${(e) => this._handleItemMouseDown(e, item)}
				@mouseup=${(e) => this._handleItemMouseUp(e, item)}
				@mouseleave=${(e) => this._handleItemMouseLeave(e, item)}
				@touchstart=${(e) => this._handleItemTouchStart(e, item)}
				@touchend=${(e) => this._handleItemTouchEnd(e, item)}
				@contextmenu=${(e) => this._handleItemContextMenu(e, item)}
				.config=${item}
				tabindex="0"
				class="state-item"
				style="background-color: ${finalBackgroundColor}"
			>
				<ha-icon
					class="state-icon ${iconClass}"
					.icon=${icon}
					style="color: ${finalIconColor}"
				/>
			</ha-card>
		`;
	}

	// Check if an item is a template
	_isTemplate(item) {
		return item?.includes('{');
	}

	// Get the value, by checking if it's a template, otherwise assume it's
	// an entity and get it's state
	_getValue(item) {
		if (this._isTemplate(item)) {
			this._tryConnect(item);
		}

		return this._isTemplate(item)
			? this._templateResults[item]?.result?.toString()
			: this.hass.states[item]?.state;
	}

	// Returns the raw value passed if not a template, otherwise evaluate the template
	_getValueRawOrTemplate(item) {
		if (this._isTemplate(item)) {
			this._tryConnect(item);
		}

		return this._isTemplate(item) ? this._templateResults[item]?.result?.toString() : item;
	}

	// Check if a segment is an icon (supports mdi:, phu:, hass:, etc.)
	_isIcon(segment) {
		// Must contain : but not start with entity:
		if (!segment.includes(':') || segment.startsWith('entity:')) {
			return false;
		}

		// Common icon prefixes we recognize
		const iconPrefixes = ['mdi', 'phu', 'hass', 'fapro', 'fab', 'fas', 'far', 'custom'];
		const parts = segment.split(':');

		// Must have at least 2 parts (prefix:name) or 3 parts (prefix:name:color)
		if (parts.length < 2 || parts.length > 3) {
			return false;
		}

		// First part must be a recognized icon prefix
		return iconPrefixes.includes(parts[0].toLowerCase());
	}

	// Parse icon segment to extract icon name and color
	_parseIconSegment(segment) {
		const parts = segment.split(':');

		if (parts.length === 2) {
			// Simple icon: mdi:home, phu:my-icon
			return {
				iconName: segment,
				iconColor: this._getDefaultIconColor(),
			};
		} else if (parts.length === 3) {
			// Icon with color: mdi:home:red, phu:my-icon:#ff0000
			const iconName = `${parts[0]}:${parts[1]}`;
			const color = parts[2];
			return {
				iconName: iconName,
				iconColor: color,
			};
		}

		// Fallback
		return {
			iconName: segment,
			iconColor: this._getDefaultIconColor(),
		};
	}

	// Get default icon color (text color or configured color)
	_getDefaultIconColor() {
		// First try the configured icon color, then fall back to secondary text color
		const configuredColor = this._getValueRawOrTemplate(this._config.secondary_icon_color);
		const textColor = this._getValueRawOrTemplate(this._config.secondary_color);

		// If secondary_icon_color is the same as default, use text color
		if (configuredColor === 'var(--secondary-text-color)' || !configuredColor) {
			return textColor || 'var(--secondary-text-color)';
		}

		return configuredColor;
	}

	// Convert color to rgba with specified opacity
	_convertColorToRgba(color, opacity) {
		// Handle CSS variables
		if (color.startsWith('var(')) {
			// For CSS variables, we'll create a fallback rgba with reasonable defaults
			if (color.includes('--primary-color')) {
				return `rgba(61, 90, 254, ${opacity})`; // Default primary color
			} else if (color.includes('--secondary-text-color')) {
				return `rgba(158, 158, 158, ${opacity})`; // Default secondary text color
			} else {
				return `rgba(61, 90, 254, ${opacity})`; // Fallback to primary color
			}
		}

		// Handle hex colors
		if (color.startsWith('#')) {
			const hex = color.substring(1);
			const r = parseInt(hex.substring(0, 2), 16);
			const g = parseInt(hex.substring(2, 4), 16);
			const b = parseInt(hex.substring(4, 6), 16);
			return `rgba(${r}, ${g}, ${b}, ${opacity})`;
		}

		// Handle rgb/rgba colors
		if (color.startsWith('rgb')) {
			const values = color.match(/\d+/g);
			if (values && values.length >= 3) {
				return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${opacity})`;
			}
		}

		// Handle named colors (basic fallback)
		const namedColors = {
			'red': '255, 0, 0',
			'green': '0, 128, 0',
			'blue': '0, 0, 255',
			'orange': '255, 165, 0',
			'yellow': '255, 255, 0',
			'purple': '128, 0, 128',
			'pink': '255, 192, 203',
			'grey': '128, 128, 128',
			'gray': '128, 128, 128',
			'white': '255, 255, 255',
			'black': '0, 0, 0'
		};

		const colorLower = color.toLowerCase();
		if (namedColors[colorLower]) {
			return `rgba(${namedColors[colorLower]}, ${opacity})`;
		}

		// Fallback to a semi-transparent version of the primary color
		return `rgba(61, 90, 254, ${opacity})`;
	}

	// Process secondary info to support icons, entities, and line breaks
	_processSecondaryInfo(secondary) {
		if (!secondary) return null;

		// First process any templates
		const processedSecondary = this._getValueRawOrTemplate(secondary);
		if (!processedSecondary) return null;

		// Split by line breaks first (support both \n and \\n)
		const lines = processedSecondary.replace(/\\n/g, '\n').split('\n');
		const processedLines = lines.map((line) => {
			const parts = [];
			
			// Process escape sequences for spacing:
			// \s = single space, \s2 = 2 spaces, \s3 = 3 spaces, etc.
			const lineWithSpaces = line
				.replace(/\\s(\d+)/g, (match, num) => '\u00A0'.repeat(parseInt(num)))
				.replace(/\\s/g, '\u00A0');
			
			// Split by spaces to identify segments
			const segments = lineWithSpaces.split(/(\s+)/); // Split preserving spaces

			segments.forEach((segment) => {
				if (this._isIcon(segment)) {
					// Parse icon syntax: icon-name or icon-name:color
					const { iconName, iconColor } = this._parseIconSegment(segment);
					const iconSize = this._getValueRawOrTemplate(
						this._config.secondary_icon_size || '16px'
					);
					const iconSpacing = this._getValueRawOrTemplate(
						this._config.secondary_icon_spacing || '0px'
					);
					parts.push(
						html`<ha-icon
							.icon=${iconName}
							style="margin: 0 ${iconSpacing}; vertical-align: middle; color: ${iconColor}; --mdc-icon-size: ${iconSize};"
						></ha-icon>`
					);
				} else if (segment.startsWith('entity:')) {
					// Entity state
					const entityId = segment.substring(7);
					const entityState = this.hass?.states?.[entityId]?.state || 'unknown';
					parts.push(entityState);
				} else if (segment.trim()) {
					// Regular text
					parts.push(segment);
				} else {
					// Preserve spaces
					parts.push(segment);
				}
			});

			return parts;
		});

		return processedLines;
	}

	// Extract and monitor entities referenced in secondary info
	_connectSecondaryEntities(secondary) {
		if (!secondary || !this.hass) return;

		const entityMatches = secondary.match(/entity:([a-zA-Z0-9_.]+)/g);
		if (entityMatches) {
			entityMatches.forEach((match) => {
				const entityId = match.substring(7);
				// We don't need to do anything special here, the entity state will be read directly
				// from this.hass.states in _processSecondaryInfo
			});
		}
	}

	// Disconnect all template subscriptions
	async _tryDisconnect() {
		for (const item in this._templateResults) {
			this._tryDisconnectKey(item);
		}
	}

	async _tryDisconnectKey(item) {
		const unsubRenderTemplate = this._unsubRenderTemplates.get(item);
		if (!unsubRenderTemplate) {
			return;
		}

		try {
			const unsub = await unsubRenderTemplate;
			unsub();
			this._unsubRenderTemplates.delete(item);
		} catch (err) {
			if (err.code === 'not_found' || err.code === 'template_error') {
				// If we get here, the connection was probably already closed. Ignore.
			} else {
				throw err;
			}
		}
	}

	// Try and subscribe to a template
	async _tryConnect(item) {
		if (
			this._unsubRenderTemplates.get(item) !== undefined ||
			!this.hass ||
			!this._config ||
			!this._isTemplate(item)
		) {
			return;
		}

		try {
			const sub = this._subscribeRenderTemplate(
				this.hass.connection,
				(result) => {
					this._templateResults = {
						...this._templateResults,
						[item]: result,
					};
				},
				{
					template: item ?? '',
					variables: {
						config: this._config,
						user: this.hass.user?.name,
						entity: this.hass.states[this._config.entity],
					},
					strict: true,
				}
			);

			this._unsubRenderTemplates.set(item, sub);
			await sub;
		} catch (err) {
			this._unsubRenderTemplates.delete(item);
		}
	}

	async _subscribeRenderTemplate(conn, onChange, params) {
		return conn.subscribeMessage((msg) => onChange(msg), {
			type: 'render_template',
			...params,
		});
	}

	forwardHaptic(hapticType) {
		this._fireEvent(this, 'haptic', hapticType);
	}

	// Send a dom event
	_fireEvent(node, type, detail, options) {
		options = options || {};
		detail = detail === null || detail === undefined ? {} : detail;
		const event = new Event(type, {
			bubbles: options.bubbles === undefined ? true : options.bubbles,
			cancelable: Boolean(options.cancelable),
			composed: options.composed === undefined ? true : options.composed,
		});
		event.detail = detail;
		node.dispatchEvent(event);
		return event;
	}

	static get styles() {
		return css`
			:host {
				--main-color: rgb(var(--rgb-grey));
				--state-icon-size: 1.8rem;
				--state-item-size: 45px;
				--card-primary-font-size: 18px;
				--card-primary-font-weight: 600;
				--card-primary-line-height: 1.3;
				--card-secondary-font-weight: 400;
				--card-secondary-font-size: 14px;
				--card-secondary-line-height: 1.2;
				--spacing: 8px;
				--border-radius: 12px;
				--state-border-radius: 50%;

				/* Home Assistant card defaults */
				box-sizing: border-box;
				border-radius: var(--ha-card-border-radius, 12px);
				border-width: var(--ha-card-border-width, 1px);
				border-style: solid;
				border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));

				/* Card shadows */
				box-shadow: var(--ha-card-box-shadow, var(--material-shadow-elevation-2));
				transition: box-shadow 0.3s ease;
			}

			:host:hover {
				box-shadow: var(--material-shadow-elevation-4);
			}

			ha-card {
				border-radius: inherit;
				background: var(--card-background-color);
				overflow: hidden;
				position: relative;
				z-index: 1;
				border: none;
				width: 100%;
				height: 100%;
				box-shadow: none;
			}

			ha-card:hover {
				cursor: pointer;
			}

			.container {
				display: flex;
				align-items: stretch;
				justify-content: space-between;
				padding: 16px 8px 16px 16px;
				height: var(--card-height, 204px);
				position: relative;
				z-index: 2;
				/* Ensure background circle can overflow */
				overflow: visible;
			}

			.content-main {
				display: flex;
				flex-direction: column;
				justify-content: space-between;
				flex: 1;
				min-width: 0;
				gap: 12px;
			}

			.text-content {
				display: flex;
				flex-direction: column;
				justify-content: flex-start;
				min-width: 0;
				align-self: flex-start;
			}

			.icon-container {
				position: relative;
				display: flex;
				align-items: center;
				justify-content: center;
				flex-shrink: 0;
				margin-bottom: var(--icon-margin-bottom, -60px);
				margin-left: var(--icon-margin-left, -10px);
				width: var(--main-icon-size, 130px);
				height: var(--main-icon-size, 130px);
				/* Allow background circle to overflow */
				overflow: visible;
			}

			.icon-background {
				position: absolute;
				/* Position the large circle to overflow bottom-left */
				top: calc(var(--main-icon-size, 130px) / 2 - var(--background-circle-size, 170px) / 2);
				left: calc(var(--main-icon-size, 130px) / 2 - var(--background-circle-size, 170px) / 2);
				width: var(--background-circle-size, 170px);
				height: var(--background-circle-size, 170px);
				border-radius: 50%;
				z-index: 1;
			}

			.icon {
				position: relative;
				z-index: 2;
				display: flex;
				align-items: center;
				justify-content: center;
				width: var(--main-icon-size, 130px);
				height: var(--main-icon-size, 130px);
			}

			.icon ha-icon {
				--mdc-icon-size: var(--main-icon-size, 130px);
				color: var(--icon-color);
				filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
			}

			.primary {
				font-weight: var(--card-primary-font-weight);
				font-size: var(--card-primary-font-size);
				line-height: var(--card-primary-line-height);
				color: var(--primary-text-color);
				text-overflow: ellipsis;
				overflow: hidden;
				white-space: nowrap;
				margin-bottom: 6px;
			}

			.secondary {
				font-weight: var(--card-secondary-font-weight);
				font-size: var(--card-secondary-font-size);
				line-height: var(--card-secondary-line-height);
				color: var(--secondary-text-color);
				text-overflow: ellipsis;
				overflow: hidden;
				white-space: nowrap;
			}

			.content-right {
				display: flex;
				align-items: center;
				flex-shrink: 0;
			}

			.states {
				display: flex;
				flex-direction: column;
				gap: var(--states-vertical-gap, 12px);
				align-items: center;
				height: calc(var(--card-height, 204px) + 32px);
				justify-content: flex-start;
				padding-top: 20px;
			}

			.states.reverse-order {
				flex-direction: column-reverse;
				padding-bottom: 20px;
				padding-top: 0;
			}

			.state-item {
				display: flex;
				align-items: center;
				justify-content: center;
				width: var(--state-item-size);
				height: var(--state-item-size);
				border-radius: var(--state-border-radius);
				transition: all 0.2s ease;
				position: relative;
				z-index: 1;
				border: none;
			}

			.state-item:hover {
				box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
			}

			.state-icon {
				--mdc-icon-size: var(--state-icon-size);
				transition: color 0.2s ease;
				color: var(--primary-text-color);
			}

			.state-icon.on {
				color: var(--primary-color);
			}

			.state-icon.off {
				color: var(--secondary-text-color);
			}

			.invalid-entity {
				color: var(--error-color);
				font-size: 10px;
				text-align: center;
			}

			/* Material-You Theme Compatibility */
			@media (prefers-color-scheme: dark) {
				ha-card {
					background: var(--card-background-color, var(--ha-card-background, #1f1f1f));
				}
			}

			/* Responsive adjustments */
			@media (max-width: 768px) {
				.container {
					padding: 12px 6px 12px 12px;
					height: calc(var(--card-height, 204px) * 0.86); /* Proportional scaling */
				}

				.states {
					height: calc(var(--card-height, 204px) * 0.86 + 24px);
					padding-top: 0;
					gap: calc(var(--states-vertical-gap, 12px) * 0.67);
				}

				.states.reverse-order {
					padding-top: 0;
					padding-bottom: 0;
				}

				:host {
					--icon-size: 60px;
					--icon-background-size: 140px;
					--state-item-size: 38px;
					--state-icon-size: 1.4rem;
				}
			}
		`;
	}
}

customElements.define('myroom-card-minimalist', RoomCard);

console.log(
	`%c MyRoomCardMinimalist %c ${packageInfo.version} `,
	'color: white; background: #002aff; font-weight: 700;',
	'color: #002aff; background: white; font-weight: 700;'
);
