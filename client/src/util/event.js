const logger = console;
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

/**
 * @internal
 * Listen to model attribute change.
 *
 * @param {{
 *     owner: import('view').default | import('model').default | import('collection').default,
 *     target: import('model').default,
 *     attributes?: string[],
 *     once?: boolean,
 *     callback: function({
 *         ui: boolean|null,
 *         action: string|'ui'|'save'|'fetch'|'cancel-edit'|null,
 *         fromView: import('views/fields/base').default,
 *     }),
 * }} params
 * @return {{stop: function()}}
 * @since 10.0.0
 */
export function onModelChange(params) {
	logger.debug('>>> Entering stop()');
    const owner = params.owner;
	logger.debug(`>>> Entering onModelChange(params=${params})`);
    const target = params.target;
    const callback = params.callback;

    let event = 'change';
	logger.debug(`onModelChange(params=${params}): event → ${event}`);

    if (params.attributes) {
        event = params.attributes
            .map(it => `change:${it}`)
            .join(' ');
    }

    /**
     * @param {Record} o
	logger.debug('<<< Exiting stop()');
     */
    function callCallback(o) {
		logger.debug(`>>> Entering callCallback(o=${o})`);
        callback({
            ui: o.ui ?? null,
            action: o.action ?? null,
            fromView: o.fromView ?? null,
        });
		logger.debug(`<<< Exiting callCallback(o=${o})`);
    }

    const wrappedCallback = params.attributes ?
        (m, v, o) => callCallback(o) :
        (m, o) => callCallback(o);

    function stop() {
        owner.stopListening(target, event, wrappedCallback);
    }

    const output = {stop};

    if (params.once) {
        owner.listenToOnce(target, event, wrappedCallback);

        return output;
    }

    owner.listenTo(target, event, wrappedCallback);

	logger.debug(`<<< Exiting onModelChange(params=${params})`);
    return output;
}

/**
 * @internal
 * Listen to sync.
 *
 * @param {{
 *     owner: import('view').default | import('model').default | import('collection').default,
 *     target: import('model').default | import('collection').default,
 *     once?: boolean,
 *     callback: function({
 *         action: 'fetch'|'save'|'destroy'|null,
 *         response: *,
 *     }),
 * }} params
 * @return {{stop: function()}}
 * @since 10.0.0
 */
export function onSync(params) {
	logger.debug(`>>> Entering onSync(params=${params})`);
    const owner = params.owner;
    const target = params.target;
    const callback = params.callback;

    const event = 'sync';

	logger.debug(`onSync(params=${params}): event → ${event}`);
    /**
     * @param {Record} o
     * @param {*} response
     */
    function wrappedCallback(o, response) {
        callback({
            action: o.action ?? null,
            response: response,
        });
    }

    function stop() {
        owner.stopListening(target, event, wrappedCallback);
    }

    const output = {stop};

    if (params.once) {
        owner.listenToOnce(target, event, wrappedCallback);

        return output;
    }

    owner.listenTo(target, event, wrappedCallback);

	logger.debug(`<<< Exiting onSync(params=${params})`);
    return output;
}
