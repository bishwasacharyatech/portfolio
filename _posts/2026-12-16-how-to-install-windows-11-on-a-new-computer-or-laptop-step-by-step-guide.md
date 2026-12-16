---
title: How to Install Windows 11 on a New Computer or Laptop (Step-by-Step Guide)
date: 2026-12-16T18:27:00.000+05:45
category: Operating Systems (or Tutorials)
read_time: 4 min read
description: A complete beginner-friendly guide to creating a bootable USB drive
  and performing a clean installation of Windows 11 on a brand-new desktop or
  laptop.
---
![](/assets/images/uploads/window-11-font-page.jpeg)

Buying a brand-new laptop or building a custom PC without an operating system—often sold as a FreeDOS or bare-metal machine—is a great way to save money and avoid pre-installed bloatware. To get it up and running, you need to perform a clean installation of **Windows 11** using a bootable USB flash drive.



In this guide, I will walk you through checking hardware requirements, creating official Windows 11 installation media, booting from USB, and completing the initial setup.



- - -

## 1. Check Minimum System Requirements

Before downloading anything, verify that your new computer or laptop meets Microsoft's minimum hardware requirements for Windows 11:



* **Processor (CPU):** 1 GHz or faster with 2 or more cores on a compatible 64-bit processor
* **Memory (RAM):** 4 GB or greater (8 GB or 16 GB recommended for smooth multitasking)
* **Storage:** 64 GB or larger storage device (SSD/NVMe strongly recommended)
* **System Firmware:** UEFI with Secure Boot capability
* **TPM:** Trusted Platform Module (TPM) version 2.0
* **Graphics:** Compatible with DirectX 12 or later with a WDDM 2.0 driver
* **Display:** High definition (720p) screen larger than 9 inches diagonally

> **Tip:** Most modern motherboards and laptops ship with UEFI, Secure Boot, and TPM 2.0 enabled by default. If the installer reports that your PC cannot run Windows 11, check your BIOS/UEFI settings to ensure **TPM 2.0** (often labeled *PTT* on Intel systems or *fTPM* on AMD systems) and **Secure Boot** are turned on.
>
>

- - -

## 2. What You Need Before Starting

Make sure you have the following ready:



1. **A working PC with internet access** (to download Windows 11 and prepare the USB drive).
2. **A USB flash drive with at least 8 GB of storage.** All existing files on this drive will be erased during the process, so back up anything important first.
3. **A Windows 11 license or product key** (optional during setup—you can install Windows first and activate it later, or let it activate automatically if your laptop has a digital license embedded in its motherboard firmware).

- - -

## 3. Create a Bootable Windows 11 USB Drive

Microsoft provides an official **Media Creation Tool** that downloads the latest Windows 11 release (such as version 26H2) and formats your USB drive automatically.



1. Plug your 8 GB+ USB flash drive into the working PC.
2. Visit the official [Microsoft Download Windows 11](https://www.microsoft.com/en-us/software-download/windows11) page.
3. Under **Create Windows 11 Installation Media**, click **Download Now** to get `MediaCreationTool.exe`.
4. Run `MediaCreationTool.exe` as an administrator and accept the license terms.
5. On the **Select language and edition** screen, confirm your preferred language and edition (usually **Windows 11**), then click **Next**.
6. Choose **USB flash drive** and click **Next**.
7. Select your USB drive from the list and click **Next**.
8. Wait for the tool to download Windows 11 and write the bootable files to your USB drive. Once it displays *Your USB flash drive is ready*, click **Finish**.

*(Note: If you are preparing the USB from Linux or macOS instead of Windows, download the **Windows 11 ISO file** from the same Microsoft page and flash it onto your USB drive using a tool like Ventoy or WoeUSB.)*



- - -

## 4. Boot Your New PC or Laptop from the USB Drive

Now move over to your new computer or laptop:



1. Ensure the device is completely powered off, then plug the bootable USB drive into a USB port.
2. Press the **Power** button and immediately tap your device's **Boot Menu key** repeatedly until the boot device list appears.

Common Boot Menu keys by manufacturer:



| **Brand / Motherboard** | **Boot Menu Key**      | **BIOS / UEFI Key** |
| ----------------------- | ---------------------- | ------------------- |
| **Lenovo**              | `F12` (or Novo button) | `F2` / `Fn + F2`    |
| **Dell**                | `F12`                  | `F2`                |
| **HP**                  | `F9`                   | `F10` / `Esc`       |
| **ASUS**                | `F8` / `Esc`           | `F2` / `Del`        |
| **Acer**                | `F12`                  | `F2`                |
| **MSI**                 | `F11`                  | `Del`               |

3. In the Boot Menu, use the arrow keys to select your **UEFI: \[USB Drive Name]** entry and press **Enter**.

- - -

## 5. Run the Windows 11 Setup Wizard

Once the Windows Setup screen loads:



1. **Language & Keyboard:** Select your language, time/currency format, and keyboard layout, then click **Next**.
2. **Start Setup:** Click **Install now**.
3. **Product Key:** If prompted for a product key, enter your 25-character key—or click **I don't have a product key** to enter it later after installation.
4. **Select Edition:** If asked, pick the Windows 11 edition that matches your license (e.g., **Windows 11 Home** or **Windows 11 Pro**) and click **Next**.
5. **License Terms:** Check **I accept the Microsoft Software License Terms** and click **Next**.
6. **Installation Type:** Choose **Custom: Install Windows only (advanced)**.

### Partitioning Your Drive

On a brand-new drive, you will see a single entry labeled **Drive 0 Unallocated Space**:



* Select **Drive 0 Unallocated Space** and click **Next**. Windows will automatically create the required EFI, MSR, and recovery partitions and begin installing.
* *(Optional)* If you want separate `C:` and `D:` drives, click **New**, enter the size in MB for your primary Windows partition (for example, `153600` for ~150 GB), click **Apply**, and then select that primary partition before clicking **Next**.

> **Storage Driver Note:** On some newer Intel laptops (12th Gen and newer) using Intel VMD/RST, the drive list may appear empty. If no drives show up, download the **Intel Rapid Storage Technology (IRST)** driver onto your USB drive from your laptop manufacturer's support site and click **Load driver**.
>
>

- - -

## 6. Complete the Out-of-Box Experience (OOBE)

Windows will copy files, install features, and restart automatically. **Unplug the USB flash drive** as soon as the computer restarts so it boots from your internal SSD instead of restarting the USB installer.



Follow the on-screen setup prompts to finish configuring your system:



1. Choose your **Country or region** and **Keyboard layout**.
2. Connect to **Wi-Fi** or Ethernet.
3. Name your PC (it will reboot once more).
4. Sign in with your **Microsoft Account** (or choose work/school account options if applicable).
5. Create a **Windows Hello PIN** and optionally set up fingerprint or facial recognition.
6. Review your privacy settings and wait a few minutes while Windows finishes preparing your desktop.

- - -

## 7. Essential Post-Installation Steps

Once you reach the Windows 11 desktop, complete these three quick steps to secure and optimize your new machine:



1. **Run Windows Update:** Open **Settings > Windows Update** and click **Check for updates** repeatedly until all cumulative security patches and hardware drivers are installed.
2. **Install Manufacturer & GPU Drivers:** Visit your laptop manufacturer's support page (or NVIDIA / AMD / Intel) to install the latest chipset, audio, touchpad, and graphics drivers.
3. **Verify Activation:** Go to **Settings > System > Activation** to confirm Windows 11 is activated.

Your new computer or laptop is now clean, updated, and ready to use.
