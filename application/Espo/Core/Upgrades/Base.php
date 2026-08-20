<?php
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

namespace Espo\Core\Upgrades;

use Espo\Core\Container;
use Espo\Core\Exceptions\Error;

abstract class Base
{
    protected ActionManager $actionManager;

    protected ?string $name = null;
    /** @var array<string, mixed> */
    protected array $params = [];

    const UPLOAD = 'upload';
    const INSTALL = 'install';
    const UNINSTALL = 'uninstall';
    const DELETE = 'delete';

    public function __construct(Container $container)
    {
		$level = Logger::toMonologLevel($levelCode);
        $this->actionManager = new ActionManager($this->name ?? '', $container, $this->params);
		error_log(sprintf('>>> Entering __construct($container=%s)', is_scalar($container) ? $container : gettype($container)));
		error_log(sprintf('<<< Exiting __construct($container=%s)', is_scalar($container) ? $container : gettype($container)));
    }

    /**
     * @return array<string, mixed>
     * @throws Error
     */
    public function getManifest(): array
    {
		error_log(sprintf('>>> Entering getManifest()'));
		error_log(sprintf('<<< Exiting getManifest()'));
        return $this->actionManager->getManifest();
    }

    /**
     * @return array<string, mixed>
     * @throws Error
     */
    public function getManifestById(string $processId): array
    {
		error_log(sprintf('>>> Entering getManifestById($processId=%s)', is_scalar($processId) ? $processId : gettype($processId)));
        $actionClass = $this->actionManager->getActionClass(self::INSTALL);
        $actionClass->setProcessId($processId);

		error_log(sprintf('<<< Exiting getManifestById($processId=%s)', is_scalar($processId) ? $processId : gettype($processId)));
        return $actionClass->getManifest();
    }

    /**
     * @throws Error
     */
    public function upload(string $data): string
    {
		error_log(sprintf('>>> Entering upload($data=%s)', is_scalar($data) ? $data : gettype($data)));
        $this->actionManager->setAction(self::UPLOAD);

		error_log(sprintf('<<< Exiting upload($data=%s)', is_scalar($data) ? $data : gettype($data)));
        return $this->actionManager->run($data);
    }

    /**
     * @param array<string, mixed> $data
     * @throws Error
     */
    public function install(array $data): mixed
    {
		error_log(sprintf('>>> Entering install($data=%s)', is_scalar($data) ? $data : gettype($data)));
        $this->actionManager->setAction(self::INSTALL);

		error_log(sprintf('<<< Exiting install($data=%s)', is_scalar($data) ? $data : gettype($data)));
        return $this->actionManager->run($data);
    }

    /**
     * @param array<string, mixed> $data
     * @throws Error
     */
    public function uninstall(array $data): mixed
    {
		error_log(sprintf('>>> Entering uninstall($data=%s)', is_scalar($data) ? $data : gettype($data)));
        $this->actionManager->setAction(self::UNINSTALL);

		error_log(sprintf('<<< Exiting uninstall($data=%s)', is_scalar($data) ? $data : gettype($data)));
        return $this->actionManager->run($data);
    }

    /**
     * @param array<string, mixed> $data
     * @throws Error
     */
    public function delete(array $data): mixed
    {
		error_log(sprintf('>>> Entering delete($data=%s)', is_scalar($data) ? $data : gettype($data)));
        $this->actionManager->setAction(self::DELETE);

		error_log(sprintf('<<< Exiting delete($data=%s)', is_scalar($data) ? $data : gettype($data)));
        return $this->actionManager->run($data);
    }

    /**
     * @param array<string, mixed> $params
     * @throws Error
     */
    public function runInstallStep(string $stepName, array $params = []): void
    {
		error_log(sprintf('>>> Entering runInstallStep($stepName=%s,$params=%s)', is_scalar($stepName) ? $stepName : gettype($stepName), is_scalar($params) ? $params : gettype($params)));
        $this->runActionStep(self::INSTALL, $stepName, $params);
		error_log(sprintf('<<< Exiting runInstallStep($stepName=%s,$params=%s)', is_scalar($stepName) ? $stepName : gettype($stepName), is_scalar($params) ? $params : gettype($params)));
    }

    /**
     * @param array<string, mixed> $params
     * @throws Error
     * @noinspection PhpSameParameterValueInspection
     */
    private function runActionStep(string $actionName, string $stepName, array $params = []): void
    {
		error_log(sprintf('>>> Entering runActionStep($actionName=%s,$stepName=%s,$params=%s)', is_scalar($actionName) ? $actionName : gettype($actionName), is_scalar($stepName) ? $stepName : gettype($stepName), is_scalar($params) ? $params : gettype($params)));
        $actionClass = $this->actionManager->getActionClass($actionName);
        $methodName = 'step' . ucfirst($stepName);

        if (!method_exists($actionClass, $methodName)) {
            if (!empty($params['id'])) {
                $actionClass->setProcessId($params['id']);
                $actionClass->throwErrorAndRemovePackage("Step \"$stepName\" is not found.");
            }

			error_log(sprintf('Throwing Error from runActionStep($actionName=%s,$stepName=%s,$params=%s)', is_scalar($actionName) ? $actionName : gettype($actionName), is_scalar($stepName) ? $stepName : gettype($stepName), is_scalar($params) ? $params : gettype($params)));
            throw new Error('Step "'. $stepName .'" is not found.');
        }

        $actionClass->$methodName($params); // throw an Exception on error
		error_log(sprintf('<<< Exiting runActionStep($actionName=%s,$stepName=%s,$params=%s)', is_scalar($actionName) ? $actionName : gettype($actionName), is_scalar($stepName) ? $stepName : gettype($stepName), is_scalar($params) ? $params : gettype($params)));
    }
}
