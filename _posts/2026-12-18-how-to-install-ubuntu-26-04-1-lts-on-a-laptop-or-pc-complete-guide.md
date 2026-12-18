---
title: How to Install Ubuntu 26.04.1 LTS on a Laptop or PC (Complete Guide)
date: 2026-12-18T09:27:00.000+05:45
category: Linux Ubuntu  Ubuntu 26.04.1 LTS  Linux Installation  Linux for
  Beginners  Bootable USB  Rufus  Operating Systems
read_time: "6 minutes "
description: Learn how to install Ubuntu 26.04.1 LTS on a laptop or desktop
  using a bootable USB. Follow this beginner-friendly guide to download Ubuntu,
  create installation media, configure partitions, and complete setup.
image: https://ubuntu.com/os/docs/latest/_images/ubuntu-26-04-desktop.png
---
# How to Install Ubuntu 26.04.1 LTS on a Laptop or PC (Complete Beginner's Guide)

Have you ever wanted to try Linux but did not know where to start?

Ubuntu is one of the most beginner-friendly Linux distributions. It is free, open-source, and suitable for everyday computing, programming, learning Linux commands, and exploring cybersecurity.

In this guide, we will install Ubuntu 26.04.1 LTS (Resolute Raccoon) on a laptop or desktop computer. You will learn how to download Ubuntu, create a bootable USB drive, boot from it, and complete the installation.

No previous Linux experience is required.



![](https://ubuntu.com/os/docs/latest/_images/ubuntu-26-04-desktop.png)

*Image credit: Canonical / Ubuntu.https://ubuntu.com/os/docs/latest/_images/ubuntu-26-04-desktop.png*

## What Is Ubuntu?

Ubuntu is a free and open-source Linux-based operating system developed by Canonical and the Ubuntu community.

It is commonly used for:

* Everyday desktop computing.
* Software development and programming.
* Learning Linux commands and system administration.
* Networking and cybersecurity labs.
* Cloud computing and server management.
* Running development tools and applications.

Ubuntu is based on Debian and uses the APT package management system to install and update software.

## What Does LTS Mean?

LTS stands for Long-Term Support.

Ubuntu LTS releases are designed for stability and long-term use. Ubuntu 26.04 LTS receives five years of standard security and maintenance updates, with additional coverage available through Ubuntu Pro.

## Ubuntu 26.04.1 LTS: Basic Information

| Detail              | Information                            |
| ------------------- | -------------------------------------- |
| Operating system    | Ubuntu Desktop                         |
| Version             | 26.04.1 LTS                            |
| Codename            | Resolute Raccoon                       |
| Developer           | Canonical and Ubuntu community         |
| Base                | Debian                                 |
| Architecture        | Intel/AMD 64-bit and ARM 64-bit images |
| Desktop environment | GNOME                                  |
| Package management  | APT and Snap                           |
| License             | Free and open-source software          |

## 1. System Requirements

Before installing Ubuntu, check whether your computer meets the requirements.

| Component | Requirement                                |
| --------- | ------------------------------------------ |
| Storage   | At least 25 GB                             |
| USB drive | 8 GB or larger recommended                 |
| Processor | Compatible 64-bit processor                |
| Internet  | Helpful for updates and additional drivers |

Actual performance depends on your hardware and workload. Check the official [Ubuntu system requirements](https://ubuntu.com/server/docs/reference/installation/system-requirements/) before installation.

## 2. What You Need Before Installation

Prepare these items before starting:

* A laptop or desktop computer.
* A USB flash drive with at least 8 GB capacity.
* A working internet connection.
* Another device or external drive for backing up important files.
* Rufus software if you are creating the USB from Windows.

**Important:** Creating the bootable USB will erase the USB drive. Back up its contents first.

If you plan to replace Windows completely, back up your personal files before continuing. Choosing the wrong disk option during installation can erase your existing operating system and data.

## 3. Download Ubuntu 26.04.1 LTS

First, download the official Ubuntu ISO image.

Visit the official Ubuntu Desktop download page:

[Download Ubuntu Desktop](https://ubuntu.com/download/desktop)

Find Ubuntu 26.04.1 LTS and select the appropriate download for your computer architecture.

For most modern Intel and AMD laptops and desktop computers, choose the 64-bit PC (AMD64) image.

The ISO file is the installation image that we will write to the USB drive.

![](https://ubuntu.com/os/docs/latest/_images/download-an-ubuntu-image.png)

*Image credit: Canonical / Ubuntu.https://ubuntu.com/os/docs/latest/_images/download-an-ubuntu-image.png*

## 4. Create a Bootable USB Using Rufus

A bootable USB allows your computer to start the Ubuntu installer without needing an existing Ubuntu installation.

If you are using Windows, Rufus is one option.

### Step 1: Download Rufus

Visit the official website:

[Download Rufus](https://rufus.ie/)

Download the latest version of Rufus and open the application.

### Step 2: Insert Your USB Drive

Connect your USB flash drive to your computer.

Open Rufus.

Find the Device option and select your USB drive.

Double-check that you selected the correct USB device.

![](https://ubuntu.com/os/docs/latest/_images/rufus-detects-usb.png)

*Image credit: Canonical / Ubuntu documentation.*

*https://ubuntu.com/os/docs/latest/_images/rufus-detects-usb.png*

### Step 3: Select the Ubuntu ISO File

Click SELECT in Rufus.

Find the Ubuntu ISO file you downloaded.

Select it and confirm that the correct ISO file appears under Boot selection.

![](https://ubuntu.com/os/docs/latest/_images/rufus-iso-selected.png)

*Image credit: Canonical / Ubuntu documentation.* 

*https://ubuntu.com/os/docs/latest/_images/rufus-iso-selected.png*

### Step 4: Configure Rufus

For a typical modern computer, use these settings when appropriate:

| Setting          | Recommended option |
| ---------------- | ------------------ |
| Boot selection   | Ubuntu ISO file    |
| Partition scheme | GPT                |
| Target system    | UEFI (non CSM)     |
| File system      | Leave the default  |

Your computer's firmware configuration matters. If your machine uses Legacy BIOS rather than UEFI, the appropriate settings may differ.

### Step 5: Start Writing

Click START.

If Rufus displays an ISOHybrid prompt, select **Write in ISO Image mode**.

Confirm the warning that the USB drive will be erased.

Wait until the process finishes.

When Rufus displays READY, click Close.

![](https://ubuntu.com/os/docs/latest/_images/rufus-finished-writing.png)

*Image credit: Canonical / Ubuntu documentation.* 

*https://ubuntu.com/os/docs/latest/_images/rufus-finished-writing.png*

Your bootable Ubuntu USB is now ready.

## 5. Boot Your Computer From the USB Drive

Now you need to start your computer using the USB drive.

1. Keep the bootable USB connected.
2. Restart your computer.
3. Open the boot menu during startup.
4. Select your USB drive from the list.
5. Press Enter to continue.

F12 is a common boot-menu key on many computers. Other systems may use Esc, F2, F9 or F10.

These keys vary by model. Check your computer manufacturer's documentation if they do not work.

## 6. Start the Ubuntu Installer

After booting from the USB, the Ubuntu startup screen should appear.

You will usually see two choices:

* **Install Ubuntu:** Begin installing Ubuntu on your computer.
* **Try Ubuntu:** Run Ubuntu from the USB without permanently installing it.

If you want to test hardware compatibility first, choose Try Ubuntu. You can explore the desktop, check Wi-Fi, test audio, and return to the installer when ready.

To install Ubuntu, choose Install Ubuntu.

![](https://ubuntu.com/os/docs/latest/_images/try-or-install-ubuntu.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/try-or-install-ubuntu.png*

## 7. Choose Language and Keyboard Layout

The installer will guide you through the initial configuration.

Select your preferred language.

Configure accessibility options if needed.

Select your keyboard layout.

Continue to the next screen.

Choose the keyboard layout that matches your physical keyboard. If you are unsure, use the keyboard test field if it is available.

![](https://ubuntu.com/os/docs/latest/_images/choose-your-language.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/choose-your-language.png*

![](https://ubuntu.com/os/docs/latest/_images/keyboard-layout.png)

*Image credit: Canonical / Ubuntu.https://ubuntu.com/os/docs/latest/_images/keyboard-layout.png*

## 8. Connect to the Internet

Connect your computer to a Wi-Fi network or Ethernet connection if available.

An internet connection can help Ubuntu download updates and additional drivers during installation.

If you do not have internet access, you can usually continue with the installation and update the system later.

![](https://ubuntu.com/os/docs/latest/_images/internet-connection.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/internet-connection.png*

## 9. Choose Installation Options

Ubuntu provides an interactive installation process for most users.

You may see options for:

* Default or extended application selection.
* Third-party software and additional media or hardware support.

For a typical beginner installation, the default application selection is sufficient. You can install additional applications later using App Center.

Review the third-party software options before continuing.

## 10. Choose the Disk Installation Option

This is the most important step because it determines what happens to your existing data.

Ubuntu provides different installation options depending on your current disk configuration.

![](https://ubuntu.com/os/docs/latest/_images/disk-setup.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/disk-setup.png*

### Option A: Erase Disk and Install Ubuntu

Choose this only if you want Ubuntu to replace the existing operating system on the selected disk.

**Warning:** This option erases the selected disk, including its existing partitions and data.

Do not choose it if you want to keep Windows or other files on that disk.

### Option B: Install Ubuntu Alongside Another Operating System

If the installer detects a supported existing operating system, it may offer an option to install Ubuntu alongside it.

This allows you to choose between operating systems when starting your computer.

Before using this option, back up your data and make sure you understand the disk layout.

If Windows BitLocker is enabled, the installer may not be able to safely access the encrypted Windows installation. Follow the [official BitLocker instructions](https://ubuntu.com/desktop/docs/en/latest/how-to/bitlocker-during-ubuntu-installation/) before proceeding.

### Option C: Manual Installation

Manual partitioning is intended for advanced users who want to configure partitions themselves.

If you are installing Linux for the first time, avoid manual partitioning unless you understand partitions, filesystems, and mount points.

**Beginner recommendation:** Do not select an erase-disk or manual-partitioning option unless you understand exactly which disk and partitions will be changed.

## 11. Create Your User Account

After configuring the disk, the installer asks you to create your account.

You may need to enter:

* Your full name.
* Your computer name.
* Your username.
* A strong password.

Choose a strong, unique password. Keep the option requiring your password to log in enabled, especially if you use a laptop.

![](https://ubuntu.com/os/docs/latest/_images/create-your-account.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/create-your-account.png*

## 12. Select Your Time Zone

Choose your location on the map or select the appropriate time zone.

For Nepal, select:

`Asia/Kathmandu`

Check that the displayed time is correct before continuing.

![](https://ubuntu.com/os/docs/latest/_images/select-your-timezone.png)

*Image credit: Canonical / Ubuntu.* 

## 13. Review and Install Ubuntu

Before starting the installation, Ubuntu displays a summary of your selected configuration.

Review the following:

* Installation type.
* Selected storage device.
* Disk changes.
* User account settings.
* Other installation options.

If everything is correct, click Install and confirm the changes.

![](https://ubuntu.com/os/docs/latest/_images/ready-to-install.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/ready-to-install.png*

Ubuntu will now copy the required files and configure your system.

Wait for the installation to finish. Do not turn off your computer during this process.

## 14. Restart Your Computer

When the installation is complete, Ubuntu will ask you to restart.

Click Restart Now.

When prompted, remove the installation USB drive.

Press Enter if the installer asks you to continue.

Allow the computer to restart.

Log in using the username and password you created.

![](https://ubuntu.com/os/docs/latest/_images/installation-complete.png)

*Image credit: Canonical / Ubuntu. https://ubuntu.com/os/docs/latest/_images/installation-complete.png*

Congratulations! Ubuntu is now installed on your computer.

## 15. Update Ubuntu After Installation

After logging in, check for available software and security updates.

You can use the graphical Software Updater application or the Terminal.

To open the Terminal, press:

`Ctrl + Alt + T`

Run the following command to refresh the package information:

```
sudo apt update
```

Then install available package updates:

```
sudo apt upgrade
```

If prompted, enter your password and confirm the installation.

You can also clean up packages that are no longer required:

```
sudo apt autoremove
```

### What Do These Commands Do?

| Command               | Purpose                                         |
| --------------------- | ----------------------------------------------- |
| `sudo apt update`     | Refreshes package information                   |
| `sudo apt upgrade`    | Installs available package updates              |
| `sudo apt autoremove` | Removes unused automatically installed packages |

Note: `apt update` refreshes package information; it does not itself install software updates.

## 16. Useful Ubuntu Commands for Beginners

Here are some basic commands worth learning after installing Ubuntu.

| Command    | Purpose                                      |
| ---------- | -------------------------------------------- |
| `pwd`      | Displays the current directory               |
| `ls`       | Lists files and folders                      |
| `cd`       | Changes directory                            |
| `mkdir`    | Creates a directory                          |
| `touch`    | Creates an empty file                        |
| `clear`    | Clears the terminal screen                   |
| `whoami`   | Displays the current username                |
| `uname -a` | Displays system information                  |
| `ip a`     | Displays network interfaces and IP addresses |
| `df -h`    | Displays disk space usage                    |
| `free -h`  | Displays memory usage                        |

Try these commands one at a time. Understanding the Linux terminal will help you as you progress toward system administration, networking, and cybersecurity.

## 17. Common Ubuntu Installation Problems

### Problem 1: USB Drive Does Not Appear in the Boot Menu

Possible causes:

* The USB was not created correctly.
* The USB port or drive has a problem.
* The computer's firmware is configured differently.

What to try:

* Recreate the bootable USB using Rufus.
* Try another USB port.
* Check your manufacturer's boot-menu instructions.
* Verify the UEFI or Legacy boot configuration.

### Problem 2: Ubuntu Installer Does Not Detect the Disk

Some computers use Intel Rapid Storage Technology (Intel RST), which may prevent the installer from accessing the storage device.

Do not randomly change storage-controller settings. If Windows is installed, changing these settings without preparation can make Windows fail to boot.

Follow the [official Ubuntu Intel RST instructions](https://ubuntu.com/desktop/docs/en/latest/how-to/intel-rst-during-ubuntu-installation/).

### Problem 3: Installation Is Very Slow

Possible reasons include:

* A slow USB flash drive.
* A slow hard drive.
* Insufficient system resources.
* Hardware compatibility problems.

Try another USB drive or USB port and check the health of your storage device.

### Problem 4: Wi-Fi Does Not Work After Installation

Possible reasons include unsupported wireless hardware or missing drivers.

Try connecting through Ethernet if available, check Software Updater, and consult your laptop manufacturer's hardware documentation.

## 18. What to Do After Installing Ubuntu

Installing Ubuntu is only the beginning. Use your new system to build practical Linux skills.

Here are some activities to try:

1. Explore the Ubuntu desktop and settings.
2. Learn basic Linux terminal commands.
3. Create files and folders using the terminal.
4. Install and remove applications.
5. Learn how Linux manages users and permissions.
6. Explore network commands such as `ip a`.
7. Learn how package management works with APT.
8. Practice updating and securing your system.

If your long-term goal is cybersecurity, understanding Linux fundamentals is an important starting point. You do not need to jump straight into advanced security tools.

## Conclusion

Ubuntu 26.04.1 LTS is a practical starting point for anyone who wants to learn Linux.

In this tutorial, we covered downloading the Ubuntu ISO, creating a bootable USB with Rufus, starting the installer, choosing disk options, creating a user account, and updating the system after installation.

The most important lesson is to understand the disk options before installing. A wrong selection can erase your existing data.

Keep practicing the terminal, explore the operating system, and build your Linux knowledge one step at a time.

## Frequently Asked Questions (FAQ)

### Is Ubuntu free?

Yes. Ubuntu Desktop is free to download and use.

### Can I install Ubuntu without removing Windows?

Yes. You can install Ubuntu alongside Windows using a supported dual-boot setup. Back up your data and follow the official dual-boot instructions carefully.

### Can I install Ubuntu using an 8 GB USB drive?

Ubuntu recommends a USB flash drive with at least 8 GB capacity for the installation media.

### Is Ubuntu suitable for beginners?

Yes. Ubuntu provides a graphical desktop and a guided installer, making it a practical distribution for people who are new to Linux.

### Do I need to know Linux commands before installing Ubuntu?

No. You can install Ubuntu using its graphical installer. You can learn terminal commands after installation.

### What is the difference between Ubuntu and Kali Linux?

Ubuntu is a general-purpose operating system for desktop use, development, and servers. Kali Linux is designed for penetration testing and security auditing.

We will explore Kali Linux in Day 2 of this series.

## Official Resources

* [Download Ubuntu Desktop](https://ubuntu.com/download/desktop)
* [Official Ubuntu Installation Guide](https://ubuntu.com/os/docs/latest/tutorial/install-ubuntu/install-ubuntu-desktop/)
* [Try Ubuntu Without Installing](https://ubuntu.com/os/docs/latest/tutorial/try-ubuntu-desktop/)
* [Ubuntu Release Downloads](https://releases.ubuntu.com/26.04/)
* [Download Rufus](https://rufus.ie/)

## Image Credits

The installation screenshots in this article are sourced from the official Ubuntu documentation maintained by Canonical.

* Ubuntu desktop screenshot: Canonical / Ubuntu Documentation.
* Rufus screenshots: Canonical / Ubuntu Documentation.
* Ubuntu installer screenshots: Canonical / Ubuntu Documentation.

Images are included for educational and explanatory purposes. Refer to the source website's applicable terms for reuse and redistribution.
