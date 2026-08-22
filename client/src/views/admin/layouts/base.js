/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

/** @module module:views/admin/layouts/base */

import View from 'view';
const logger = console;

class LayoutBaseView extends View {

    /**
     * @type {string}
     */
    scope
    /**
     * @type {string}
     */
    type

    events = {
        /** @this LayoutBaseView */
        'click button[data-action="save"]': function () {
			logger.debug('>>> Entering function()');
            this.actionSave();
			logger.debug('<<< Exiting function()');
        },
        /** @this LayoutBaseView */
        'click button[data-action="cancel"]': function () {
            this.cancel();
        },
        /** @this LayoutBaseView */
        'click button[data-action="resetToDefault"]': function () {
            this.confirm(this.translate('confirmation', 'messages'), () => {
                this.resetToDefault();
            });
        },
        /** @this LayoutBaseView */
        'click button[data-action="remove"]': function () {
            this.actionDelete();
        },
    }

    buttonList = [
        {
            name: 'save',
            label: 'Save',
            style: 'primary',
        },
        {
            name: 'cancel',
            label: 'Cancel',
        },
    ]

    // noinspection JSUnusedGlobalSymbols
    dataAttributes = null
    dataAttributesDefs = null
    dataAttributesDynamicLogicDefs = null

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = _.clone(this.buttonList);
        this.events = _.clone(this.events);
        this.scope = this.options.scope;
        this.type = this.options.type;
        this.realType = this.options.realType;
        this.setId = this.options.setId;
        this.em = this.options.em;
		logger.debug(`setup(): this.scope → ${this.scope}`);

        const defs = /** @type {Record} */this.getMetadata()
            .get(['clientDefs', this.scope, 'additionalLayouts', this.type]) ?? {};

		logger.debug(`setup(): defs → ${defs}`);
		logger.debug(`setup(): this.type → ${this.type}`);
		logger.debug(`setup(): this.realType → ${this.realType}`);
		logger.debug(`setup(): this.setId → ${this.setId}`);
        this.typeDefs = defs;

        this.dataAttributeList = Espo.Utils.clone(defs.dataAttributeList || this.dataAttributeList);

        this.isCustom = !!defs.isCustom;

		logger.debug(`setup(): this.em → ${this.em}`);
        if (this.isCustom && this.em) {
            this.buttonList.push({
                name: 'remove',
                label: 'Remove',
            })
        }

		logger.debug(`setup(): this.typeDefs → ${this.typeDefs}`);
        if (!this.isCustom) {
			logger.debug('<<< Exiting setup()');
            this.buttonList.push({
                name: 'resetToDefault',
                label: 'Reset to Default',
            });
        }
		logger.debug(`setup(): this.isCustom → ${this.isCustom}`);
    }

    actionSave() {
		logger.debug('>>> Entering actionSave()');
        this.disableButtons();
        Espo.Ui.notify(this.translate('saving', 'messages'));

        this.save(this.enableButtons.bind(this));
		logger.debug('<<< Exiting actionSave()');
    }

    disableButtons() {
		logger.debug('>>> Entering disableButtons()');
        this.$el.find('.button-container button').attr('disabled', 'disabled');
		logger.debug('<<< Exiting disableButtons()');
    }

    enableButtons() {
		logger.debug('>>> Entering enableButtons()');
        this.$el.find('.button-container button').removeAttr('disabled');
		logger.debug('<<< Exiting enableButtons()');
    }

    setConfirmLeaveOut(value) {
		logger.debug(`>>> Entering setConfirmLeaveOut(value=${value})`);
        this.getRouter().confirmLeaveOut = value;
		logger.debug(`<<< Exiting setConfirmLeaveOut(value=${value})`);
    }

    setIsChanged() {
		logger.debug('>>> Entering setIsChanged()');
        this.isChanged = true;
        this.setConfirmLeaveOut(true);
		logger.debug(`setIsChanged(): this.isChanged → ${this.isChanged}`);
    }

    setIsNotChanged() {
		logger.debug('>>> Entering setIsNotChanged()');
        this.isChanged = false;
        this.setConfirmLeaveOut(false);
    }

    save(callback) {
		logger.debug(`>>> Entering save(callback=${callback})`);
        const layout = this.fetch();

		const _start_save = Date.now();
		logger.debug(`save(callback=${callback}): layout → ${layout}`);
        if (!this.validate(layout)) {
            this.enableButtons();

			logger.info(`save(callback=${callback}): API call took ${Date.now() - _start_save} ms`);
			logger.debug(`<<< Exiting save(callback=${callback})`);
            return false;
        }

        this.getHelper()
            .layoutManager
            .set(this.scope, this.type, layout, () => {
                Espo.Ui.success(this.translate('Saved'));

                this.setIsNotChanged();

                if (typeof callback === 'function') {
                    callback();
                }

                this.getHelper().broadcastChannel.postMessage('update:layout');
            }, this.setId)
            .catch(() => this.enableButtons());
			logger.error(`Exception in save(callback=${callback}): (no error binding)`);
    }

    resetToDefault() {
		logger.debug('>>> Entering resetToDefault()');
        this.getHelper().layoutManager.resetToDefault(this.scope, this.type, () => {
            this.loadLayout(() => {
                this.setIsNotChanged();

                this.prepareLayout().then(() => this.reRender());
            });

        }, this.options.setId);
		logger.debug('<<< Exiting resetToDefault()');
    }

    prepareLayout() {
		logger.debug('>>> Entering prepareLayout()');
		logger.debug('<<< Exiting prepareLayout()');
        return Promise.resolve();
    }

    reset() {
		logger.debug('>>> Entering reset()');
        this.render();
		logger.debug('<<< Exiting reset()');
    }

    fetch() {}

    unescape(string) {
		logger.debug(`>>> Entering unescape(string=${string})`);
        if (string === null) {
            return '';
        }

        const map = {
            '&amp;': '&',
            '&lt;': '<',
            '&gt;': '>',
            '&quot;': '"',
            '&#x27;': "'",
        };

        const reg = new RegExp('(' + _.keys(map).join('|') + ')', 'g');
		logger.debug(`unescape(string=${string}): reg → ${reg}`);

        return ('' + string).replace(reg, match => {
		logger.debug(`<<< Exiting unescape(string=${string})`);
            return map[match];
        });
    }

    getEditAttributesModalViewOptions(attributes) {
		logger.debug(`>>> Entering getEditAttributesModalViewOptions(attributes=${attributes})`);
		logger.debug(`<<< Exiting getEditAttributesModalViewOptions(attributes=${attributes})`);
        return {
            name: attributes.name,
            scope: this.scope,
            attributeList: this.dataAttributeList,
            attributeDefs: this.dataAttributesDefs,
            dynamicLogicDefs: this.dataAttributesDynamicLogicDefs,
            attributes: attributes,
            languageCategory: this.languageCategory,
            headerText: ' ',
        };
    }

    openEditDialog(attributes) {
		logger.debug(`>>> Entering openEditDialog(attributes=${attributes})`);
        const name = attributes.name;

		logger.debug(`openEditDialog(attributes=${attributes}): name → ${name}`);
        const viewOptions = this.getEditAttributesModalViewOptions(attributes);
		logger.debug(`openEditDialog(attributes=${attributes}): viewOptions → ${viewOptions}`);

        this.createView('editModal', 'views/admin/layouts/modals/edit-attributes', viewOptions, view => {
            view.render();

            this.listenToOnce(view, 'after:save', attributes => {
                this.trigger('update-item', name, attributes);

                const $li = $("#layout ul > li[data-name='" + name + "']");

                for (const key in attributes) {
                    $li.attr('data-' + key, attributes[key]);
                    $li.data(key, attributes[key]);
                    $li.find('.' + key + '-value').text(attributes[key]);
                }

                view.close();

                this.setIsChanged();
            });
        });
    }

    cancel() {
		logger.debug('>>> Entering cancel()');
        this.loadLayout(() => {
            this.setIsNotChanged();

            if (this.em) {
                this.trigger('cancel');

                return;
            }

            this.prepareLayout().then(() => this.reRender());
        });
		logger.debug('<<< Exiting cancel()');
    }

    /**
     * @abstract
     * @protected
     * @param {function} callback
     */
    loadLayout(callback) {}

    // noinspection JSUnusedLocalSymbols
    validate(layout) {
        return true;
    }

    actionDelete() {
		logger.debug('>>> Entering actionDelete()');
        this.confirm(this.translate('confirmation', 'messages'))
            .then(() => {
                this.disableButtons();

                Espo.Ui.notifyWait();

                Espo.Ajax
                    .postRequest('Layout/action/delete', {
                        scope: this.scope,
                        name: this.type,
                    })
                    .then(() => {
                        Espo.Ui.success(this.translate('Removed'), {suppress: true});

                        this.trigger('after-delete');
                    })
                    .catch(() => {
                        this.enableButtons();
                    });
            });
    }
}

export default LayoutBaseView;
